import { Link } from 'react-router-dom'
import useTitle from '../hooks/useTitle.js'

export default function NotFound() {
  useTitle('Not found')
  return (
    <div className="wrap page">
      <h1>Nothing here</h1>
      <p className="lede">There is no page at this address.</p>
      <p><Link className="button" to="/">Go to the desk</Link></p>
    </div>
  )
}
