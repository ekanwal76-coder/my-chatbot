import Link from "next/link";
import { login } from "../actions";
import Form from "../Form";
export default function Page() {
  return (<><h1>Log in to Nexus AI</h1>
    <Form action={login} submit="Log in" fields={[["identifier","Email or username","text","username"],["password","Password","password","current-password"]]} />
    <p><Link href="/signup">Sign up</Link> | <Link href="/forgot">Forgot password?</Link></p></>);
}
