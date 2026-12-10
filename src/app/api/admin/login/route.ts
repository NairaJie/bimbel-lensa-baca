import { prosesLogin, prosesLogout } from "@/lib/loginBersama";

// Login staf (admin dan guru) dengan username + kata sandi.
export async function POST(request: Request) {
  return prosesLogin(request, "staf");
}

export async function DELETE() {
  return prosesLogout("staf");
}
