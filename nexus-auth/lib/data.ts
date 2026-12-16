import { db } from "./db";
// Ownership rule: every query takes userId from requireUser(), never from the browser.
export const listChats = (userId: string) => db.chat.findMany({ where: { userId } });
export const getChat = (userId: string, id: string) => db.chat.findFirst({ where: { id, userId } });
export const createChat = (userId: string, title: string) => db.chat.create({ data: { userId, title: title.slice(0, 80) } });
export const deleteChat = (userId: string, id: string) => db.chat.deleteMany({ where: { id, userId } });
