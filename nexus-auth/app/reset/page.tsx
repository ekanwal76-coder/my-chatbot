import { reset } from "../actions";
import Form from "../Form";
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (<><h1>Choose a new password</h1><Form action={reset} token={token} submit="Save password" fields={[["password","New password","password","new-password"],["confirm","Confirm password","password","new-password"]]} /></>);
}
