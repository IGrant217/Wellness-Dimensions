import { useLocation } from "wouter";
import { Loader2, User, LogOut, Trophy } from "lucide-react";
import { useGetProfile, useUpdateProfile, useGetRewards, getGetProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { removeToken, removeUser } from "@/lib/auth";
import { useEffect, useRef, useState } from "react";
import { useAppTheme } from "@/context/AppThemeContext";
import ThemePickerDrawer from "@/components/ThemePickerDrawer";

const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  school: z.string().min(2, "School name is required"),
});

export default function Profile() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { theme: activeTheme } = useAppTheme();
  const [themeDrawerOpen, setThemeDrawerOpen] = useState(false);

  const { data: profile, isLoading } = useGetProfile();
  const { data: rewards, isLoading: rewardsLoading } = useGetRewards();
  const updateMutation = useUpdateProfile();

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", school: "" },
  });

  const initializedForId = useRef<number | null>(null);
  useEffect(() => {
    if (profile && initializedForId.current !== profile.id) {
      initializedForId.current = profile.id;
      form.reset({ name: profile.name, school: profile.school });
    }
  }, [profile, form]);

  const onSubmit = (data: z.infer<typeof profileSchema>) => {
    updateMutation.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "Profile updated successfully!" });
        queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey() });
      }
    });
  };

  const handleLogout = () => {
    removeToken();
    removeUser();
    setLocation("/login");
  };

  if (isLoading) {
    return <div className="flex justify-center p-12"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>;
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <User className="h-8 w-8 text-primary" />
          Profile
        </h1>
        <Button variant="destructive" onClick={handleLogout}>
          <LogOut className="w-4 h-4 mr-2" /> Logout
        </Button>
      </div>

      <div className="grid md:grid-cols-3 gap-8 mb-8">
        <Card className="md:col-span-1 border-none shadow-none bg-transparent">
          <CardContent className="flex flex-col items-center pt-6">
            <Avatar className="w-32 h-32 mb-4 border-4 border-white shadow-xl">
              <AvatarImage src={profile?.avatarUrl ?? ""} />
              <AvatarFallback className="text-4xl bg-primary/10 text-primary">
                {profile?.name?.charAt(0) ?? "U"}
              </AvatarFallback>
            </Avatar>
            <h2 className="text-xl font-bold text-center">{profile?.name}</h2>
            <p className="text-muted-foreground text-center text-sm">{profile?.email}</p>
            <div className="mt-4 w-full bg-primary/5 rounded-xl p-4 text-center border border-primary/10">
              <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-1">Total Points</p>
              <p className="text-3xl font-black text-primary">{profile?.points}</p>
            </div>
            {rewards && (
              <div className="mt-3 w-full bg-muted/50 rounded-xl p-3 text-center border border-border">
                <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-1">Level</p>
                <p className="text-lg font-bold text-foreground">{rewards.levelName}</p>
                <p className="text-xs text-muted-foreground">{rewards.pointsToNextLevel} pts to next level</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Edit Details</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="school"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>School/University</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end">
                  <Button type="submit" disabled={updateMutation.isPending}>
                    {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save Changes
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>

      {/* ── App Theme section ────────────────────────────────────────── */}
      <Card className="mb-8">
        <CardContent className="pt-6">
          {/* Section header */}
          <div className="flex items-center gap-2 mb-1">
            <span style={{ fontSize: 18 }}>🎨</span>
            <p style={{ fontSize: 15, fontWeight: 600, color: "var(--app-text)", margin: 0 }}>App Theme</p>
            <span style={{
              marginLeft: "auto",
              background: activeTheme.accent,
              color: "#fff",
              fontSize: 11,
              fontWeight: 600,
              padding: "2px 10px",
              borderRadius: 999,
            }}>
              {activeTheme.name}
            </span>
          </div>
          <p style={{ fontSize: 12, color: "var(--app-text3)", marginBottom: 16 }}>
            Customize your entire experience
          </p>

          {/* Current theme preview card */}
          <div style={{
            width: "100%",
            height: 90,
            borderRadius: 14,
            background: activeTheme.background,
            border: `1px solid ${activeTheme.borderStrong}`,
            display: "flex",
            alignItems: "center",
            overflow: "hidden",
            marginBottom: 16,
          }}>
            {/* Accent strip */}
            <div style={{ width: 6, height: "100%", background: activeTheme.accent, borderRadius: "14px 0 0 14px", flexShrink: 0 }} />
            {/* Content */}
            <div style={{ flex: 1, padding: "0 16px", display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 24 }}>{activeTheme.icon}</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: activeTheme.textPrimary }}>{activeTheme.name}</span>
              <span style={{
                marginLeft: "auto",
                background: activeTheme.accent,
                color: "#fff",
                fontSize: 11,
                fontWeight: 600,
                padding: "3px 10px",
                borderRadius: 999,
              }}>
                ✓ Active
              </span>
            </div>
          </div>

          {/* Change Theme button */}
          <button
            onClick={() => setThemeDrawerOpen(true)}
            style={{
              width: "100%",
              background: "transparent",
              border: `1.5px solid var(--app-accent)`,
              borderRadius: 10,
              padding: "12px 16px",
              fontSize: 14,
              fontWeight: 500,
              color: "var(--app-accent)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              transition: "background 0.15s",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "var(--app-tag-bg)")}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
          >
            <span>Change Theme</span>
            <span>→</span>
          </button>
        </CardContent>
      </Card>

      {/* Theme picker drawer */}
      <ThemePickerDrawer isOpen={themeDrawerOpen} onClose={() => setThemeDrawerOpen(false)} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-yellow-500" />
            Badges Earned
          </CardTitle>
        </CardHeader>
        <CardContent>
          {rewardsLoading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="animate-spin w-6 h-6 text-muted-foreground" />
            </div>
          ) : rewards?.badges && rewards.badges.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {rewards.badges.map(badge => (
                <div
                  key={badge.id}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl bg-muted/40 border border-border hover:bg-muted/60 transition-colors"
                  data-testid="badge-card"
                >
                  <span className="text-4xl">{badge.emoji}</span>
                  <p className="font-semibold text-sm text-center">{badge.name}</p>
                  <p className="text-xs text-muted-foreground text-center">{badge.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-6">No badges earned yet. Keep up your wellness activities!</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
