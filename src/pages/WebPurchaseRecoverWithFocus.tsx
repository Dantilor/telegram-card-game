import { useEffect } from 'react'
import { focusEmailAfterCheckout } from '../components/web/checkoutFocus'
import WebPurchaseRecover from './WebPurchaseRecover'

export default function WebPurchaseRecoverWithFocus() {
  useEffect(focusEmailAfterCheckout, [])
  return <WebPurchaseRecover />
}
