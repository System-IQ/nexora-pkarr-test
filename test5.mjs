import DHT from 'bittorrent-dht'

const BOOTSTRAP = [
  { host: 'router.bittorrent.com', port: 6881 },
  { host: 'router.utorrent.com', port: 6881 },
  { host: 'dht.transmissionbt.com', port: 6881 },
  { host: 'dht.libtorrent.org', port: 25401 },
  { host: 'dht.aelitis.com', port: 6881 },
]

const shortId = '483920174563'
const key = Buffer.from(shortId).toString('hex')
const value = Buffer.from(JSON.stringify({
  short_id: shortId,
  pubkey: 'test_pubkey_hex',
  endpoint_id: 'test_endpoint',
  display_name: 'Test User',
}))

// ═══ عميل النشر ═══
const dht1 = new DHT()
console.log('Starting DHT1 (publisher)...')
dht1.bootstrap(BOOTSTRAP)

dht1.on('ready', () => {
  console.log('DHT1 ready')

  // انتظر 10 ثوانٍ حتى يمتلئ جدول التوجيه
  setTimeout(() => {
    console.log('DHT1 routing table:', dht1.nodes && dht1.nodes.size || 0)

    // PUT 3 مرات
    let count = 0
    const interval = setInterval(() => {
      dht1.put({ v: value }, (err, hash, n) => {
        count++
        if (err) console.log(`PUT #${count} err:`, err.message)
        else console.log(`PUT #${count} ok, nodes: ${n}`)
        if (count >= 3) clearInterval(interval)
      })
    }, 5000)
  }, 10000)
})

// ═══ عميل البحث (بعد 90 ثانية) ═══
setTimeout(() => {
  dht1.destroy()
  console.log('\n--- GET from fresh client ---')

  const dht2 = new DHT()
  dht2.bootstrap(BOOTSTRAP)

  dht2.on('ready', () => {
    console.log('DHT2 ready')

    // انتظر 15 ثانية حتى يمتلئ جدول التوجيه
    setTimeout(() => {
      console.log('DHT2 routing table:', dht2.nodes && dht2.nodes.size || 0)

      // GET
      dht2.get(key, (err, res) => {
        if (err) {
          console.log('GET err:', err.message)
        } else if (res && res.v) {
          console.log('✓ GET SUCCESS!')
          console.log('Profile:', JSON.parse(res.v.toString()))
        } else {
          console.log('GET null')
          console.log('  DHT2 routing table was:', dht2.nodes && dht2.nodes.size || 0)
        }
        dht2.destroy()
        process.exit(0)
      })
    }, 15000)
  })
}, 90000)

setTimeout(() => {
  console.log('Timeout')
  process.exit(1)
}, 150000)
