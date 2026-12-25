import crypto from 'crypto'

function shortIdFromPubkey(pubkeyHex) {
  const hash = crypto.createHash('sha256')
    .update('nexora:short_id:' + pubkeyHex)
    .digest()
  // خذ أول 12 رقمًا من الـ hash
  const hex = hash.toString('hex').slice(0, 24)
  const num = BigInt('0x' + hex) % (BigInt(10) ** BigInt(12))
  return num.toString().padStart(12, '0')
}

// اختبار بأمثلة
const examples = [
  '92b78a77207453344f88dcad1c4666af707e236ef6f8884a9811d4c69df2d74e', // من هويتك
  '0000000000000000000000000000000000000000000000000000000000000001',
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
]

for (const pk of examples) {
  const sid = shortIdFromPubkey(pk)
  console.log(`pubkey: ${pk.slice(0, 16)}... → short_id: ${sid}`)
}

// اختبار uniqueness: 1000 pubkeys عشوائية
const seen = new Set()
let collisions = 0
for (let i = 0; i < 1000; i++) {
  const randomPk = crypto.randomBytes(32).toString('hex')
  const sid = shortIdFromPubkey(randomPk)
  if (seen.has(sid)) collisions++
  seen.add(sid)
}
console.log(`\n1000 random pubkeys → ${collisions} collisions`)
