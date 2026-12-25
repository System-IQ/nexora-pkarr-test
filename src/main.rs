use pkarr::{Client, Keypair, SignedPacket};
use pkarr::simple_dns::Name;
use pkarr::simple_dns::rdata::TXT;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    println!("=== pkarr POC (TXT + Client) ===\n");

    let keypair = Keypair::random();
    let public_key = keypair.public_key();
    println!("Public key: {}\n", public_key);

    let client = Client::builder().build()?;

    let profile = serde_json::json!({
        "short_id": "483920174563",
        "endpoint_id": "nexora_test_endpoint",
        "display_name": "Test User",
        "pubkey": "test_pubkey_hex",
    });

    println!("Signing & publishing...");
    let signed = SignedPacket::builder()
        .txt(
            Name::new_unchecked("nexora"),
            TXT::new(vec![profile.to_string()]),
            3600,
        )
        .sign(&keypair)?;

    client.publish(&signed).await?;
    println!("✓ Published!\n");

    tokio::time::sleep(std::time::Duration::from_secs(5)).await;

    println!("--- Looking up from fresh client ---");
    let client2 = Client::builder().build()?;
    match client2.get(public_key).await? {
        Some(pkt) => {
            println!("✓ Found!");
            println!("size: {} bytes", pkt.as_bytes().len());
        }
        None => println!("✗ Not found (DHT propagation - retry in 30s)"),
    }

    Ok(())
}
