//! Contract test: build a sample payload for each API schema from openapi.json and make sure the
//! Rust types deserialize it. Fails when the API adds/renames a required field the client lacks.

use std::path::Path;

use archlink_core::*;
use serde::de::DeserializeOwned;
use serde_json::{Map, Value, json};

fn spec() -> Value {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../packages/api-client/openapi.json");
    serde_json::from_str(&std::fs::read_to_string(path).expect("openapi.json")).unwrap()
}

fn sample(spec: &Value, schema: &Value) -> Value {
    if let Some(r) = schema.get("$ref").and_then(Value::as_str) {
        let name = r.rsplit('/').next().unwrap();
        return sample(spec, &spec["components"]["schemas"][name]);
    }
    if let Some(any) = schema.get("anyOf").and_then(Value::as_array) {
        // Prefer the non-null variant so nested types are exercised.
        let pick = any
            .iter()
            .find(|s| s.get("type") != Some(&json!("null")))
            .unwrap_or(&any[0]);
        return sample(spec, pick);
    }
    match schema.get("type").and_then(Value::as_str) {
        Some("object") => {
            let mut out = Map::new();
            if let Some(props) = schema.get("properties").and_then(Value::as_object) {
                for (k, v) in props {
                    out.insert(k.clone(), sample(spec, v));
                }
            }
            Value::Object(out)
        }
        Some("array") => json!([sample(spec, &schema["items"])]),
        Some("integer") => json!(1),
        Some("number") => json!(1.5),
        Some("boolean") => json!(true),
        Some("string") => match schema.get("format").and_then(Value::as_str) {
            Some("date-time") => json!("2026-12-17T10:00:00Z"),
            Some("date") => json!("2026-12-17"),
            _ => schema
                .get("enum")
                .and_then(|e| e.get(0))
                .cloned()
                .unwrap_or(json!("x")),
        },
        _ => {
            if let Some(c) = schema.get("const") {
                c.clone()
            } else {
                json!(null)
            }
        }
    }
}

fn check<T: DeserializeOwned>(spec: &Value, name: &str) {
    let schema = &spec["components"]["schemas"][name];
    assert!(
        schema.is_object(),
        "schema {name} missing from openapi.json"
    );
    let value = sample(spec, schema);
    serde_json::from_value::<T>(value.clone())
        .unwrap_or_else(|e| panic!("{name} doesn't deserialize: {e}\n{value:#}"));
}

#[test]
fn rust_types_match_the_api_schema() {
    let spec = spec();
    check::<Link>(&spec, "LinkOut");
    check::<LinkPage>(&spec, "LinkPage");
    check::<GuestLink>(&spec, "GuestLinkOut");
    check::<LinkStats>(&spec, "LinkStats");
    check::<Token>(&spec, "TokenOut");
    check::<TokenCreated>(&spec, "TokenCreated");
    check::<User>(&spec, "UserOut");
    check::<Features>(&spec, "Features");
    check::<AuthInfo>(&spec, "AuthInfo");
    check::<SessionToken>(&spec, "AuthTokenResponse");
    check::<Health>(&spec, "Health");
    check::<StatsOverview>(&spec, "StatsOverview");
}
