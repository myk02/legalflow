import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useClerk, useUser } from "@clerk/clerk-react";
import { LogOut, Settings, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface AccountMenuProps {
  avatarClassName?: string;
  buttonClassName?: string;
}

export function AccountMenu({ avatarClassName, buttonClassName }: AccountMenuProps) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const initials =
    user?.firstName?.[0] ||
    user?.primaryEmailAddress?.emailAddress?.[0]?.toUpperCase() ||
    "U";

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await signOut({ redirectUrl: "/" });
    } finally {
      setIsSigningOut(false);
      setSignOutOpen(false);
      setMenuOpen(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn("rounded-full h-9 w-9 shrink-0", buttonClassName)}
        onClick={() => setMenuOpen(true)}
        aria-label="Open account menu"
      >
        <Avatar className={cn("h-8 w-8", avatarClassName)}>
          <AvatarImage src={user?.imageUrl} alt={user?.fullName ?? "Account"} />
          <AvatarFallback className="text-xs font-medium">{initials}</AvatarFallback>
        </Avatar>
      </Button>

      <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogContent className="sm:max-w-md gap-0 p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
            <DialogTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4" />
              Account
            </DialogTitle>
            <DialogDescription className="text-left pt-2">
              {user?.fullName && (
                <span className="block font-medium text-foreground">{user.fullName}</span>
              )}
              <span className="block text-muted-foreground text-sm">
                {user?.primaryEmailAddress?.emailAddress}
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className="p-2 space-y-1">
            <Button
              variant="ghost"
              className="w-full justify-start gap-2 h-11"
              onClick={() => {
                setMenuOpen(false);
                navigate("/settings/account");
              }}
            >
              <Settings className="h-4 w-4" />
              Manage account
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start gap-2 h-11 text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={() => {
                setMenuOpen(false);
                setSignOutOpen(true);
              }}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={signOutOpen} onOpenChange={setSignOutOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Sign out?</DialogTitle>
            <DialogDescription>
              You will be signed out of LegalFlow. You can sign back in anytime.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setSignOutOpen(false)} disabled={isSigningOut}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleSignOut} disabled={isSigningOut}>
              {isSigningOut ? "Signing out…" : "Sign out"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
