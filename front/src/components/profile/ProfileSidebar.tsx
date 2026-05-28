"use client";

import { LockKeyhole, LogOut, User } from "lucide-react";

type ProfileSidebarProps = {
  fullName: string;
  email: string;
  onChangePassword: () => void;
  onLogout: () => void;
};

export function ProfileSidebar({
  fullName,
  email,
  onChangePassword,
  onLogout,
}: ProfileSidebarProps) {
  return (
    <div className="glass-card p-6">
      <div className="mb-6 flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-y-first">
          <User className="h-8 w-8 text-b-first" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">{fullName}</h2>
          <p className="text-sm text-slate-500">{email}</p>
          <button
            type="button"
            onClick={onChangePassword}
            className="mt-3 flex w-full cursor-pointer flex-row items-center text-left text-orange-300 hover:underline"
          >
            <LockKeyhole className="mr-2 h-4 w-4 shrink-0" />
            Сменить пароль
          </button>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="mt-1 flex w-full cursor-pointer flex-row items-center text-left text-red-500 hover:underline"
          >
            <LogOut className="mr-2 h-4 w-4 shrink-0" />
            Выйти из аккаунта
          </button>
        </div>
      </div>
    </div>
  );
}
