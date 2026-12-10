import { prosesLogout } from "@/lib/loginBersama";

export async function POST() {
  return prosesLogout("ortu");
}
