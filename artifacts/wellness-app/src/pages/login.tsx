import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLogin, useRegister } from "@workspace/api-client-react";
import { setToken, setUser } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  school: z.string().optional(),
});

type LoginForm = z.infer<typeof loginSchema>;
type RegisterForm = z.infer<typeof registerSchema>;

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const loginMutation = useLogin();
  const registerMutation = useRegister();

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const registerForm = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", school: "Maryville University" },
  });

  const onLogin = (data: LoginForm) => {
    loginMutation.mutate({ data }, {
      onSuccess: (res) => {
        setToken(res.token);
        setUser(res.user);
        toast({ title: "Welcome back!" });
        setLocation("/");
      },
      onError: () => {
        toast({
          title: "Login failed",
          description: "Invalid email or password. Please try again.",
          variant: "destructive",
        });
      },
    });
  };

  const onRegister = (data: RegisterForm) => {
    registerMutation.mutate({ data }, {
      onSuccess: (res) => {
        setToken(res.token);
        setUser(res.user);
        toast({ title: "Account created successfully!" });
        setLocation("/");
      },
      onError: () => {
        toast({
          title: "Registration failed",
          description: "Could not create account. Email may already be in use.",
          variant: "destructive",
        });
      },
    });
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background">
      {/* Animated Wheel Section */}
      <div className="w-full md:w-1/2 flex items-center justify-center bg-sidebar/50 p-8">
        <div className="relative w-64 h-64 md:w-96 md:h-96 animate-spin-in">
          <div style={{ animation: 'slowSpin 20s linear infinite', transformOrigin: 'center center', width: '100%', height: '100%' }}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-xl">
            {/* Wheel segments defined manually for pure CSS animation without complex component */}
            <path d="M50 50 L50 0 A50 50 0 0 1 85.35 14.64 Z" fill="#4CAF50" />
            <path d="M50 50 L85.35 14.64 A50 50 0 0 1 100 50 Z" fill="#FFC107" />
            <path d="M50 50 L100 50 A50 50 0 0 1 85.35 85.35 Z" fill="#E91E63" />
            <path d="M50 50 L85.35 85.35 A50 50 0 0 1 50 100 Z" fill="#2196F3" />
            <path d="M50 50 L50 100 A50 50 0 0 1 14.64 85.35 Z" fill="#9C27B0" />
            <path d="M50 50 L14.64 85.35 A50 50 0 0 1 0 50 Z" fill="#009688" />
            <path d="M50 50 L0 50 A50 50 0 0 1 14.64 14.64 Z" fill="#FF5722" />
            <path d="M50 50 L14.64 14.64 A50 50 0 0 1 50 0 Z" fill="#3F51B5" />
            <circle cx="50" cy="50" r="15" fill="white" />
          </svg>
          </div>
        </div>
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes spin-in {
            0% { transform: scale(0.5) rotate(-180deg); opacity: 0; }
            100% { transform: scale(1) rotate(0deg); opacity: 1; }
          }
          .animate-spin-in { animation: spin-in 1.5s cubic-bezier(0.2, 0.8, 0.2, 1) forwards; }
          @keyframes fade-in-up {
            0% { transform: translateY(20px); opacity: 0; }
            100% { transform: translateY(0); opacity: 1; }
          }
          .animate-fade-in-up { animation: fade-in-up 0.8s ease-out 0.5s both; opacity: 0; }
          @keyframes slowSpin {
            from { transform: rotate(0deg); }
            to   { transform: rotate(360deg); }
          }
        `}} />
      </div>

      {/* Form Section */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-4">
        <Card className="w-full max-w-md animate-fade-in-up border-none shadow-xl">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold tracking-tight text-primary">8 Dimensions</CardTitle>
            <CardDescription className="text-sm font-semibold tracking-widest mt-1">OF WELLNESS</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login" data-testid="tab-login">Login</TabsTrigger>
                <TabsTrigger value="register" data-testid="tab-register">Register</TabsTrigger>
              </TabsList>
              
              <TabsContent value="login">
                <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input id="login-email" type="email" placeholder="student@maryville.edu" {...loginForm.register("email")} data-testid="input-login-email" />
                    {loginForm.formState.errors.email && (
                      <p className="text-sm text-destructive">{loginForm.formState.errors.email.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <Input id="login-password" type="password" {...loginForm.register("password")} data-testid="input-login-password" />
                    {loginForm.formState.errors.password && (
                      <p className="text-sm text-destructive">{loginForm.formState.errors.password.message}</p>
                    )}
                  </div>
                  <Button type="submit" className="w-full" disabled={loginMutation.isPending} data-testid="btn-login-submit">
                    {loginMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Sign In
                  </Button>
                </form>
              </TabsContent>
              
              <TabsContent value="register">
                <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-name">Full Name</Label>
                    <Input id="register-name" placeholder="Jane Doe" {...registerForm.register("name")} data-testid="input-register-name" />
                    {registerForm.formState.errors.name && (
                      <p className="text-sm text-destructive">{registerForm.formState.errors.name.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-email">Email</Label>
                    <Input id="register-email" type="email" placeholder="student@maryville.edu" {...registerForm.register("email")} data-testid="input-register-email" />
                    {registerForm.formState.errors.email && (
                      <p className="text-sm text-destructive">{registerForm.formState.errors.email.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-school">School</Label>
                    <Input id="register-school" placeholder="Maryville University" {...registerForm.register("school")} data-testid="input-register-school" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-password">Password</Label>
                    <Input id="register-password" type="password" {...registerForm.register("password")} data-testid="input-register-password" />
                    {registerForm.formState.errors.password && (
                      <p className="text-sm text-destructive">{registerForm.formState.errors.password.message}</p>
                    )}
                  </div>
                  <Button type="submit" className="w-full" disabled={registerMutation.isPending} data-testid="btn-register-submit">
                    {registerMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Create Account
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
