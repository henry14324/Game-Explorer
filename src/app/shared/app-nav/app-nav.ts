import { Component, ElementRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { every, filter, single } from 'rxjs';
import { SearchBar } from '../search-bar/search-bar';
import { MenuName, NavGroup, NavLink } from './models/nav-menu';
import { UserSessionService } from '../../core/services/user-session.service'

@Component({
  imports: [RouterLink, RouterLinkActive, SearchBar],
  selector: 'app-nav',
  styleUrl: './app-nav.css',
  templateUrl: './app-nav.html',
  host: {
    // Clicking anywhere outside the nav or pressing Escape closes any open menu.
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeAll()',
  },
})
export class AppNav {
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly router = inject(Router);
    protected readonly session = inject(UserSessionService);
    protected readonly appName = 'Game Explorer';

    protected readonly topLinks: NavLink[] = [
        { label: 'Home', path: '/home'}, 
        { label: 'Library', path: '/library' },
    ];

    protected readonly groups: NavGroup[] = [
        {
            id: 'games', 
            label: 'Games', 
            links: [
                { label: 'New', path: null },
                { label: 'Top Rated', path: '/top-rated' },
                { label: 'Genre', path: null },
            ],
        },
    ];

    protected readonly accountLinks: NavLink[] = [
        { label: 'My profile', path: '/profile' },
        //{ label: 'My reviews', path: null },
    ];

    protected readonly mobileOpen = signal(false);
    protected readonly searchOpen = signal(false);
    protected readonly openMenu = signal<MenuName | null>(null);

    constructor() {
        // whenever the route chnages, close the menus so they never stay open on the next page
        inject(Router)
            .events.pipe(
                filter((event) => event instanceof NavigationEnd), 
                takeUntilDestroyed(),
            )
            .subscribe(() => this.closeAll());
    }


    protected toggleMobile(): void {
        this.mobileOpen.update((open) => !open);
        this.searchOpen.set(false);
        this.openMenu.set(null);
    }

    protected toggleSearch(): void {
        this.searchOpen.update((open) => !open);
        this.mobileOpen.set(false);
        this.openMenu.set(null);
  }

    protected toggleMenu(menu: MenuName): void {
        this.openMenu.update((current) => (current === menu ? null : menu));
    }

    protected closeAll(): void {
        this.mobileOpen.set(false);
        this.searchOpen.set(false);
        this.openMenu.set(null);
    }

    protected logout(): void {
        this.session.endSession();
        this.closeAll();
        this.router.navigateByUrl('/home');
    }


    protected onDocumentClick(event: MouseEvent): void {
        if (!this.host.nativeElement.contains(event.target as Node)) {
            this.closeAll();
        }
    }
}

