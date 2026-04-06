import { Button } from "@/ui/button";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center gap-3 text-y-first">
        <h1 className="text-5xl font-bold">404</h1>
        <Link href="/">
          <Button className="cursor-pointer bg-y-first hover:bg-y-hover text-black">
            Вернуться на главную
          </Button>
        </Link>
        <p className="text-w-second mb-3">Эта страница еще в разработке</p>
    </div>
  );
}