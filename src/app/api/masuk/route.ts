import { prosesLogin } from "@/lib/loginBersama";

// Login orang tua (UC-A03).
export async function POST(request: Request) {
  return prosesLogin(request, "ortu");
}
