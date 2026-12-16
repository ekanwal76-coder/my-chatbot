import { forgot } from "../actions";
import Form from "../Form";
export default function Page() {
  return (<><h1>Reset password</h1><Form action={forgot} submit="Send reset link" fields={[["email","Email","email","email"]]} /></>);
}
