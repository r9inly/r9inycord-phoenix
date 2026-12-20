use std::ops::ControlFlow;

use crate::utils::flow;
use crate::utils::image::Image;
use crate::utils::ops::Op;

const DELETE_METHOD: u8 = 4;

// Works on both the Mac (arm64) and Windows (x86-64) builds.
// Locate Phoenix's `Client::delete_message_locally(client, channel_id, message_id)` called
// by the `delete_message` op right after `DELETE /channels/{id}/messages/{id}` completes.
// Zero hex byte patterns: anchors on the `/channels/.../messages/` route string, finds the
// enclosing op function that passes a pointer to `DELETE_METHOD` (4) as argument 1, and resolves its
// repeated local-delete callee.
pub(crate) fn locate_local_delete(image: &Image, _send_bytes: usize) -> Result<usize, String> {
    let mut route_addrs = Vec::new();
    for at in image.find(b"/messages/") {
        // Check if `/channels/` immediately precedes `/messages/` (e.g. `\x0a/channels/\x0a/messages/`).
        let base = at.saturating_sub(16);
        let Some(window) = image.read(base, (at - base) + 10) else {
            continue;
        };
        if let Some(ch_pos) = window.windows(10).position(|w| w == b"/channels/") {
            let start = base + ch_pos;
            route_addrs.push(start);
            if start > 0 {
                route_addrs.push(start - 1);
            }
        }
    }
    route_addrs.sort_unstable();
    route_addrs.dedup();

    let mut delete_polls = Vec::new();
    for addr in route_addrs {
        for site in image.lea_refs(addr) {
            let Some((from, to)) = image.function_bounds(site) else {
                continue;
            };
            // Newer builds build the method on the stack instead of pointing at a static byte.
            let has_delete_method = flow::walk(image, from, to, |insn, state| {
                let Op::Call(_) = insn.op else {
                    return ControlFlow::Continue(());
                };
                let method = match state.argument(1) {
                    flow::Value::Address(at) => image.read(at, 1).map(|byte| byte[0]),
                    pointer => match state.pointee(pointer) {
                        flow::Value::Constant(value) => Some(value as u8),
                        _ => None,
                    },
                };
                match method {
                    Some(DELETE_METHOD) => ControlFlow::Break(()),
                    _ => ControlFlow::Continue(()),
                }
            })
            .is_some();
            if has_delete_method {
                delete_polls.push((from, to));
            }
        }
    }
    delete_polls.sort_unstable();
    delete_polls.dedup();
    if delete_polls.is_empty() {
        return Err("messages: delete_message op not found".to_owned());
    }

    let mut candidates = Vec::new();
    // Older builds call it twice from one op, 978c6be8 once from each of several delete ops.
    let mut counts = std::collections::HashMap::<usize, usize>::new();
    for (from, to) in delete_polls {
        for (_, target) in image.calls_in(from, to) {
            *counts.entry(target).or_insert(0) += 1;
        }
    }
    for (callee, count) in counts {
        if count < 2 {
            continue;
        }
        let Some((cs, ce)) = image.function_bounds(callee) else {
            continue;
        };
        if cs != callee || !(0x80..=0x240).contains(&(ce - cs)) {
            continue;
        }
        let mut stored = Vec::new();
        flow::walk::<()>(image, cs, ce, |insn, state| {
            if let Op::Store { src, .. } = insn.op
                && let flow::Value::Constant(value) = state.operand(src)
            {
                stored.push(value);
            }
            ControlFlow::Continue(())
        });
        if stored.contains(&0xb) && stored.contains(&9) && image.calls_in(cs, ce).len() >= 4 {
            candidates.push(callee);
        }
    }
    candidates.sort_unstable();
    candidates.dedup();
    // Newer builds also inline it into a copy that then announces the delete, which calls more.
    let calls = |at: usize| super::locate::external_callees_of(image, at);
    let plain: Vec<usize> = candidates
        .iter()
        .copied()
        .filter(|&at| {
            candidates
                .iter()
                .all(|&other| calls(at).iter().all(|callee| calls(other).contains(callee)))
        })
        .collect();
    match plain[..] {
        [target] => Ok(target),
        _ => Err(format!(
            "messages: delete_message_locally not unique ({} matches)",
            candidates.len()
        )),
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn locates_local_delete_hook_pe() {
        let Some((_memory, image)) = crate::utils::image::testing::load("EQUICORD_TEST_PE") else {
            return;
        };
        let addr = super::locate_local_delete(&image, 0).expect("locate_local_delete");
        let (from, to) = image.function_bounds(addr).expect("local_delete bounds");
        println!("PE local_delete at {:#x}, {} bytes", addr - image.base, to - from);
        assert_eq!(from, addr);
        assert!((0x80..=0x240).contains(&(to - from)));
        // The Windows hook needs the function to take its three arguments as the detour does.
        crate::patches::locate::x86_entry(&image, addr, 3).expect("forwards (client, channel_id, message_id)");
    }
}
