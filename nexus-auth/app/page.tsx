import { requireUser } from "@/auth";
import { listChats } from "@/lib/data";
import { changePassword, logout } from "./actions";
import Form from "./Form";
export default async function Home() {
  const me = await requireUser();
  const chats = await listChats(me.id);
  return (<>
    <h1>Hi, {me.username}</h1><p>{me.email}. You have {chats.length} chats.</p>
    <p><a href="/chat">Open chat</a></p>
    <form action={logout}><button>Log out</button></form>
    <h2>Change password</h2>
    <Form action={changePassword} submit="Change password" fields={[["current","Current password","password","current-password"],["password","New password","password","new-password"],["confirm","Confirm new password","password","new-password"]]} />
  </>);
}
