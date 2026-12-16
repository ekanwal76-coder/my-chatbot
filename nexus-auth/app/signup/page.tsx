import Link from "next/link";
import { signup } from "../actions";
import Form from "../Form";
export default function Page() {
  return (<><h1>Create your account</h1>
    <Form action={signup} submit="Sign up" fields={[["username","Username","text","username"],["email","Email","email","email"],["password","Password","password","new-password"],["confirm","Confirm password","password","new-password"]]} />
    <Link href="/login">I have an account</Link></>);
}
