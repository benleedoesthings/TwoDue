import { useCallback, useEffect, useState } from "react";
import { Outlet, useSearchParams } from "react-router";
import {
  CheckCircle2,
  ChevronDown,
  Menu,
  Moon,
  Plus,
  Star,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AnimationStage } from "~/components/animations/animation-stage";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "~/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import type { AppOutletContext } from "~/lib/outlet-context";
import {
  STATE_CHANGE_EVENT,
  createList,
  loadState,
  toggleListVisibility,
  updatePreferences,
} from "~/lib/storage";
import { cn } from "~/lib/utils";
import type { TwoDueState } from "~/types/todo";

function TwoDueLogo() {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs">
        <svg
          viewBox="0 0 24 24"
          className="h-4.5 w-4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4.5 12.5l3.8 3.8L16.5 8" />
          <path d="M10.5 16.3l1.5 1.5 7.5-7.8" opacity="0.72" />
        </svg>
      </div>
      <span className="text-xl font-semibold tracking-tight text-foreground">
        TwoDue
      </span>
    </div>
  );
}

export default function AppLayout() {
  const [state, setState] = useState<TwoDueState>(() => loadState());
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [listsExpanded, setListsExpanded] = useState(true);
  const [createListOpen, setCreateListOpen] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [quickCreateRequest, setQuickCreateRequest] = useState<{
    listId: string;
    nonce: number;
  } | null>(null);
  const [isDark, setIsDark] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  const starredOnly = searchParams.get("filter") === "starred";

  // Sync with storage events emitted by CRUD helpers
  useEffect(() => {
    setState(loadState());
    const handleStateChange = (event: Event) => {
      const custom = event as CustomEvent<TwoDueState>;
      if (custom.detail) {
        setState(custom.detail);
      } else {
        setState(loadState());
      }
    };
    window.addEventListener(STATE_CHANGE_EVENT, handleStateChange);
    return () => window.removeEventListener(STATE_CHANGE_EVENT, handleStateChange);
  }, []);

  // Apply theme to <html>
  useEffect(() => {
    const theme = state.preferences.theme;
    const prefersDark =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    const nextDark = theme === "dark" || (theme === "system" && prefersDark);
    document.documentElement.classList.toggle("dark", nextDark);
    setIsDark(nextDark);
  }, [state.preferences.theme]);

  const handleToggleTheme = () => {
    updatePreferences({ theme: isDark ? "light" : "dark" });
  };

  const handleToggleSound = () => {
    updatePreferences({ soundEnabled: !state.preferences.soundEnabled });
  };

  const handleCreateListSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) return;
    createList(trimmed);
    setNewListName("");
    setCreateListOpen(false);
  };

  const handleQuickCreateFromSidebar = () => {
    const visibleLists = [...state.lists]
      .sort((a, b) => a.order - b.order)
      .filter((l) => l.visibleOnBoard);

    if (visibleLists.length > 0) {
      setQuickCreateRequest({
        listId: visibleLists[0].id,
        nonce: Date.now(),
      });
      setMobileMenuOpen(false);
    } else {
      setCreateListOpen(true);
    }
  };

  const clearQuickCreateRequest = useCallback(() => {
    setQuickCreateRequest(null);
  }, []);

  const openCreateListDialog = useCallback(() => {
    setCreateListOpen(true);
  }, []);

  const sortedLists = [...state.lists].sort((a, b) => a.order - b.order);

  const sidebarContent = (
    <div className="flex h-full flex-col gap-3 p-3">
      {/* Google Tasks pill "+ Create" button */}
      <button
        type="button"
        onClick={handleQuickCreateFromSidebar}
        className="flex h-12 w-fit items-center gap-3 rounded-2xl border border-border/80 bg-card px-5 text-sm font-medium text-foreground shadow-sm transition-all hover:bg-accent/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Plus className="h-5 w-5 text-primary" />
        Create
      </button>

      {/* Filter links */}
      <nav aria-label="Task filters" className="mt-1 flex flex-col gap-0.5">
        <button
          type="button"
          onClick={() => {
            setSearchParams({});
            setMobileMenuOpen(false);
          }}
          className={cn(
            "flex items-center gap-3 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
            !starredOnly
              ? "bg-sidebar-accent text-sidebar-accent-foreground"
              : "text-foreground/80 hover:bg-muted",
          )}
        >
          <CheckCircle2 className="h-4 w-4" />
          All tasks
        </button>

        <button
          type="button"
          onClick={() => {
            setSearchParams({ filter: "starred" });
            setMobileMenuOpen(false);
          }}
          className={cn(
            "flex items-center gap-3 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
            starredOnly
              ? "bg-sidebar-accent text-sidebar-accent-foreground"
              : "text-foreground/80 hover:bg-muted",
          )}
        >
          <Star className="h-4 w-4" />
          Starred
        </button>
      </nav>

      {/* Lists visibility checklist */}
      <Collapsible
        open={listsExpanded}
        onOpenChange={setListsExpanded}
        className="mt-2 flex flex-col"
      >
        <CollapsibleTrigger className="flex items-center justify-between rounded-lg px-3 py-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase hover:bg-muted/70">
          <span>Lists</span>
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform duration-150",
              listsExpanded && "rotate-180",
            )}
          />
        </CollapsibleTrigger>

        <CollapsibleContent className="mt-1 flex flex-col gap-0.5">
          {sortedLists.map((list) => {
            const activeCount = state.tasks.filter(
              (t) =>
                t.listId === list.id &&
                !t.completed &&
                (!starredOnly || t.starred),
            ).length;

            return (
              <label
                key={list.id}
                className="flex cursor-pointer items-center gap-2.5 rounded-full px-3 py-1.5 text-sm text-foreground/90 transition-colors hover:bg-muted/70"
              >
                <Checkbox
                  checked={list.visibleOnBoard}
                  onCheckedChange={() => toggleListVisibility(list.id)}
                  aria-label={`Show ${list.name} on board`}
                />
                <span className="min-w-0 flex-1 truncate">{list.name}</span>
                <span className="text-xs text-muted-foreground">{activeCount}</span>
              </label>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setCreateListOpen(true);
              setMobileMenuOpen(false);
            }}
            className="mt-1 flex items-center gap-2.5 rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
          >
            <Plus className="h-4 w-4" />
            Create new list
          </button>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );

  const outletContext: AppOutletContext = {
    state,
    quickCreateRequest,
    clearQuickCreateRequest,
    openCreateListDialog,
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      {/* Top App Bar */}
      <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-background px-3 sm:px-4">
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Desktop sidebar toggle */}
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle sidebar"
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="hidden rounded-full md:inline-flex"
          >
            <Menu className="h-5 w-5" />
          </Button>

          {/* Mobile sidebar drawer toggle */}
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open menu"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-full md:hidden"
          >
            <Menu className="h-5 w-5" />
          </Button>

          <TwoDueLogo />
        </div>

        {/* Right utility controls: Sound & Theme only (no Chaos Mode selector) */}
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={
                    state.preferences.soundEnabled
                      ? "Mute sound effects"
                      : "Enable sound effects"
                  }
                  onClick={handleToggleSound}
                  className="rounded-full text-muted-foreground hover:text-foreground"
                />
              }
            >
              {state.preferences.soundEnabled ? (
                <Volume2 className="h-5 w-5" />
              ) : (
                <VolumeX className="h-5 w-5" />
              )}
            </TooltipTrigger>
            <TooltipContent>
              {state.preferences.soundEnabled ? "Sound effects: On" : "Sound effects: Off"}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
                  onClick={handleToggleTheme}
                  className="rounded-full text-muted-foreground hover:text-foreground"
                />
              }
            >
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </TooltipTrigger>
            <TooltipContent>{isDark ? "Light theme" : "Dark theme"}</TooltipContent>
          </Tooltip>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={cn(
            "hidden shrink-0 overflow-y-auto bg-sidebar transition-all duration-200 md:block",
            sidebarOpen ? "w-64 opacity-100" : "w-0 overflow-hidden opacity-0",
          )}
        >
          {sidebarContent}
        </aside>

        {/* Mobile Sheet Drawer */}
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetContent side="left" className="w-72 p-0 pt-2">
            <SheetHeader className="px-4 pb-1">
              <SheetTitle>
                <TwoDueLogo />
              </SheetTitle>
            </SheetHeader>
            {sidebarContent}
          </SheetContent>
        </Sheet>

        {/* Single-Page Multi-List Board */}
        <main className="min-w-0 flex-1 overflow-hidden">
          <Outlet context={outletContext} />
        </main>
      </div>

      {/* Create New List Dialog */}
      <Dialog open={createListOpen} onOpenChange={setCreateListOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Create new list</DialogTitle>
            <DialogDescription>
              Add a new task list column to your board.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateListSubmit} className="grid gap-4">
            <Input
              autoFocus
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="Enter list name"
              aria-label="New list name"
            />
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setCreateListOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!newListName.trim()}>
                Create list
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Fixed global stupid animation stage */}
      <AnimationStage />
    </div>
  );
}
