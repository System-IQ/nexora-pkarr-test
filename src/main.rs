use pkarr::{Client, Keypair, SignedPacket};

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    println!("=== pkarr POC ===\n");

    // 1. keypair
    let keypair = Keypair::random();
    let public_key = keypair.public_key();
    println!("Public key: {}\n", public_key);

    // 2. client (build() متزامنة)
    let client = Client::builder().build()?;

    // 3. profile → signed packet
    let profile = serde_json::json!({
        "short_id": "483920174563",
        "endpoint_id": "nexora_test_endpoint",
        "display_name": "Test User",
        "pubkey": "test_pubkey_hex",
        "note": "from pkarr test",
    });

    println!("Signing & publishing...");
    let signed = SignedPacket::builder()
        .txt("nexora".to_string(), profile.to_string().to_string().into_bytes())
        .sign(&keypair)?;

    client.publish(&signed).await?;
    println!("✓ Published!\n");

    // 4. انتظر
    tokio::time::sleep(std::time::Duration::from_secs(5)).await;

    // 5. بحث من عميل جديد
    println!("--- Looking up from fresh client ---");
    let client2 = Client::builder().build()?;
    match client2.get(public_key).await? {
        Some(packet) => {
            println!("✓ Found!");
            if let Some(txt) = packet.txt("nexora") {
                let content = String::from_utf8_lossy(&txt);
                println!("Content: {}", content);
            } else {
                println!("(no 'nexora' txt record found)");
            }
        }
        None => {
            println!("✗ Not found (DHT propagation delay - retry in 30s)");
        }
    }

    Ok(())
}
