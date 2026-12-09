import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { call } from '../api.js'

export default function Poster() {
  const { id } = useParams()
  const [item, setItem] = useState(null)
  const [qr, setQr] = useState('')
  const link = id ? `${location.origin}/item/${id}` : location.origin

  useEffect(() => {
    QRCode.toDataURL(link, { width: 600, margin: 1 }).then(setQr)
    if (id) call('get_item', { p_id: id }).then(setItem).catch(() => {})
    else setItem(null)
  }, [id, link])

  return (
    <>
      <div className="poster">
        <h1>{item ? (item.type === 'lost' ? 'LOST' : 'FOUND') : 'Lost or found something?'}</h1>
        {item && (
          <>
            <h2>{item.title}</h2>
            <p>{item.location}</p>
            {item.photo_url && <img className="photo" src={item.photo_url} alt={item.title} />}
          </>
        )}
        {qr && <img className="qr" src={qr} alt="QR code" />}
        <p><b>Scan with your phone</b></p>
        <p>TraceBack · RNS Institute of Technology</p>
        <small>{link}</small>
      </div>
      <button className="btn full narrow no-print" onClick={() => print()}>Print or save as PDF</button>
    </>
  )
}
