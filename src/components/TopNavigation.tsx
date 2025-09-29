import React from "react";
import { NavLink } from "react-router-dom";
import { Bot, LayoutDashboard, Search, Calendar, GraduationCap, FileText, Settings, LogOut, User, Brain, Unlock } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BoilerAILogo } from "@/components/BoilerAILogo";

// Purdue color scheme - using brighter gold for better visibility
const PURDUE_GOLD = "#FFD700";

// API Key Status Badge Component
function ApiKeyStatusBadge() {
  // API key management moved to CLI server
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border bg-green-500/10 border-green-500/20">
      <Unlock className="h-3 w-3 text-green-500" />
      <span className="text-xs font-medium text-green-500">AI Ready</span>
    </div>
  );
}

export function TopNavigation() {
  const { user, logout } = useAuth();
  
  const navigationItems = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "AI Assistant", href: "/ai-assistant", icon: Bot },
    { name: "Course Explorer", href: "/courses", icon: Search },
    { name: "Academic Planner", href: "/planner", icon: Calendar },
    { name: "Degree Audit", href: "/audit", icon: GraduationCap },
    { name: "Transcript Upload", href: "/transcript", icon: FileText },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  const handleLogout = () => {
    // API key management moved to CLI server
    logout();
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (!user) {
    return null;
  }

  return (
    <nav className="bg-white border-b border-gray-200 px-4 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center space-x-4">
          <BoilerAILogo className="h-8 w-8" />
          <div className="hidden md:block">
            <h1 className="text-xl font-bold text-gray-900">BoilerAI</h1>
            <p className="text-xs text-gray-500">Purdue CS Academic Advisor</p>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="hidden lg:flex items-center space-x-1">
          {navigationItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }) =>
                cn(
                  "flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive
                    ? "bg-black text-white"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                )
              }
            >
              <item.icon className="h-4 w-4" />
              <span>{item.name}</span>
            </NavLink>
          ))}
        </div>

        {/* Right side - API Status and User Menu */}
        <div className="flex items-center space-x-3">
          {/* API Key Status */}
          <ApiKeyStatusBadge />
          
          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                <div className="h-8 w-8 rounded-full bg-black text-white flex items-center justify-center text-sm font-medium">
                  {getInitials(user.name || user.email || 'U')}
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user.name}</p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </nav>
  );
}