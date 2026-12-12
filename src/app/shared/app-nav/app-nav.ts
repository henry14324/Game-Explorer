import { Component, ElementRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, single } from 'rxjs';
import { MenuName, NavGroup, NavLink } from './models/nav-menu';

@Component({
  imports: [RouterLink, RouterLinkActive],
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
    protected readonly appName = 'Game Explorer';

    protected readonly topLinks: NavLink[] = [
        { label: 'Home', path: '/landing'}, 
        { label: 'Library', path: null },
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
        {
            id: 'profile', 
            label: 'Profile', 
            links: [
                { label: 'My profile', path: null}, 
                { label: 'My reviews', path: null},
            ],
        },
    ];

    protected readonly mobileOpen = signal(false);
    protected readonly openMenu = signal<MenuName | null>(null);
}

