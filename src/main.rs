use pkarr::{Client, Keypair};

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    println!("=== pkarr POC ===\n");

    // 1. توليد keypair
    let keypair = Keypair::random();
    let public_key = keypair.public_key();
    println!("Public key: {}\n", public_key);

    // 2. النشر
    let client = Client::builder().build().await?;
    let profile = serde_json::json!({
        "short_id": "483920174563",
        "endpoint_id": "nexora_test_endpoint",
        "display_name": "Test User",
        "pubkey": "test_pubkey_hex",
        "note": "from pkarr test",
    });

    println!("Publishing...");
    let signed = keypair.sign_packet(profile.to_string().as_bytes())?;
    client.publish(&signed).await?;
    println!("✓ Published!\n");

    // 3. الانتظار حتى ينتشر
    tokio::time::sleep(std::time::Duration::from_secs(3)).await;

    // 4. البحث من عميل جديد
    println!("--- Looking up from fresh client ---");
    let client2 = Client::builder().build().await?;
    match client2.get(public_key).await? {
        Some(packet) => {
            println!("✓ Found!");
            println!("Content: {}", String::from_utf8_lossy(packet.contents()));
        }
        None => {
            println!("✗ Not found (DHT propagation delay)");
        }
    }

    Ok(())
}
