use pkarr::dht::{Dht, DhtConfig};
use pkarr::Keypair;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    println!("=== pkarr POC (dht::Dht) ===\n");

    let keypair = Keypair::random();
    let public_key = keypair.public_key();
    println!("Public key: {}\n", public_key);

    // 1. إنشاء DHT + bootstrap
    println!("Creating DHT + bootstrap...");
    let mut dht = Dht::new()?;
    dht.bootstrap()?;

    // 2. انتظار جدول التوجيه
    println!("Waiting for routing table...");
    for i in 0..30 {
        tokio::time::sleep(std::time::Duration::from_secs(1)).await;
        let n = dht.routing_table_size().unwrap_or(0);
        if i % 5 == 0 { println!("  routing table: {} nodes", n); }
        if n > 20 { println!("  ✓ table ready: {} nodes", n); break; }
    }

    // 3. النشر
    let profile = serde_json::json!({
        "short_id": "483920174563",
        "endpoint_id": "nexora_test_endpoint",
        "display_name": "Test User",
        "pubkey": "test_pubkey_hex",
        "note": "from pkarr test",
    });

    let value = profile.to_string().into_bytes();
    let key = public_key.to_bytes();

    println!("\nPublishing...");
    dht.put_mutable(key, value, &keypair).await?;
    println!("✓ Published!\n");

    // 4. انتظار انتشار
    tokio::time::sleep(std::time::Duration::from_secs(5)).await;

    // 5. بحث من DHT جديد
    println!("--- Looking up from fresh DHT ---");
    let mut dht2 = Dht::new()?;
    dht2.bootstrap()?;
    tokio::time::sleep(std::time::Duration::from_secs(10)).await;

    match dht2.get_mutable(key, &keypair).await? {
        Some(bytes) => {
            println!("✓ Found!");
            println!("Content: {}", String::from_utf8_lossy(&bytes));
        }
        None => {
            println!("✗ Not found (retry in 30s - DHT propagation)");
        }
    }

    Ok(())
}
