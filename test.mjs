import DHT from 'bittorrent-dht'

const dht = new DHT()

dht.on('ready', () => {
  console.log('DHT ready! Node ID:', dht.nodeId.toString('hex').substring(0, 16))
  console.log('Routing table size:', dht.nodes.toArray().length)
  dht.destroy()
})

dht.on('error', (e) => {
  console.log('DHT error:', e.message)
})

setTimeout(() => {
  console.log('Timeout - destroying')
  dht.destroy()
  process.exit(0)
}, 15000)
