import DHT from 'bittorrent-dht'

const shortId = '483920174563'
const key = Buffer.from(shortId).toString('hex')
const value = Buffer.from(JSON.stringify({
  short_id: shortId,
  pubkey: 'test_pubkey_hex',
  endpoint_id: 'test_endpoint',
  display_name: 'Test User',
}))

// bootstrap قوي
const BOOTSTRAP = [
  'router.bittorrent.com:6881',
  'router.utorrent.com:6881',
  'dht.transmissionbt.com:6881',
  'dht.libtorrent.org:25401',
  'dht.aelitis.com:6881',
]

const dht = new DHT()

dht.on('ready', () => {
  console.log('DHT ready')
  console.log('Routing table size:', dht.nodes && dht.nodes.size || 0)

  // PUT 3 مرات
  let count = 0
  const interval = setInterval(() => {
    dht.put({ v: value }, (err, hash, n) => {
      count++
      if (err) console.log(`PUT #${count} err:`, err.message)
      else console.log(`PUT #${count} ok, nodes: ${n}`)
      if (count >= 3) clearInterval(interval)
    })
  }, 5000)

  // GET بعد 60 ثانية
  setTimeout(() => {
    dht.destroy()
    console.log('\n--- GET ---')
    const dht2 = new DHT()
    dht2.on('ready', () => {
      dht2.get(key, (err, res) => {
        if (err) console.log('GET err:', err.message)
        else if (res && res.v) {
          console.log('GET success!')
          console.log('Profile:', JSON.parse(res.v.toString()))
        } else {
          console.log('GET null - retrying with bootstrap nodes...')
          // جرّب bootstrap مباشرة
          for (const peer of BOOTSTRAP) {
            const [host, port] = peer.split(':')
            dht2.addNode(host, parseInt(port))
          }
          setTimeout(() => {
            dht2.get(key, (err2, res2) => {
              if (res2 && res2.v) {
                console.log('GET success after bootstrap!')
                console.log('Profile:', JSON.parse(res2.v.toString()))
              } else {
                console.log('Still null')
              }
              dht2.destroy()
              process.exit(0)
            })
          }, 5000)
        }
      })
    })
  }, 60000)
})
