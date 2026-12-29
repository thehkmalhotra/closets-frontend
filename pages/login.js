import { useRouter } from 'next/router'
import ContactForm from '../components/ContactForm'

export default function Login({ toast }) {
  const router = useRouter()
  return <ContactForm type="any" title="Log in" sendPath="/auth/code" verifyPath="/auth/verify" onBack={() => router.push('/')} toast={toast} />
}
