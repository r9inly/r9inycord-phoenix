//! Which plugins aren't finished on Phoenix yet, and what's missing, so the Plugins page can
//! label them. plugin_status.json is made from the Phoenix status list on the R9inycord website.

use std::collections::HashMap;
use std::sync::OnceLock;

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Status {
    /// Some of it works.
    Partial,
    /// Not hooked up to Phoenix yet.
    NotHookedUp,
}

impl Status {
    pub fn label(self) -> &'static str {
        match self {
            Status::Partial => "Partly works",
            Status::NotHookedUp => "Not hooked up",
        }
    }
}

static STATUS: OnceLock<HashMap<String, (Status, &'static str)>> = OnceLock::new();

fn load() -> HashMap<String, (Status, &'static str)> {
    let parsed: HashMap<String, (String, String)> =
        serde_json::from_str(include_str!("plugin_status.json")).unwrap_or_default();
    parsed
        .into_iter()
        .map(|(name, (status, why))| {
            let status = if status == "partial" {
                Status::Partial
            } else {
                Status::NotHookedUp
            };
            (name, (status, &*Box::leak(why.into_boxed_str())))
        })
        .collect()
}

/// What still needs doing for this plugin on Phoenix, or None when it works fully.
pub fn of(plugin: &str) -> Option<(Status, &'static str)> {
    STATUS.get_or_init(load).get(&plugin.to_lowercase()).copied()
}

#[cfg(test)]
mod tests {
    #[test]
    fn reads_the_status_list() {
        assert!(super::of("MessageLogger").is_some_and(|(s, _)| s == super::Status::Partial));
        assert!(super::of("DisableCallIdle").is_none());
        assert!(super::of("ClientTheme").is_none());
    }
}
