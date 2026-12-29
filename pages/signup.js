import { useRouter } from 'next/router'
import ContactForm from '../components/ContactForm'

export default function Signup({ toast }) {
  const router = useRouter()
  return <ContactForm type="phone" title="Sign up with your phone" sendPath="/auth/code" verifyPath="/auth/verify" onBack={() => router.push('/')} toast={toast} />
}
