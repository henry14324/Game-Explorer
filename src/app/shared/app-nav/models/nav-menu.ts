// Which dropdown is open. Matches the id of a NavGroup.
export type MenuName = 'games' | 'profile';

export interface NavLink {
  label: string;
  // null means the page is not built yet, so the item shows as disabled
  // instead of sending users to the login redirect. Set the path once the route exists in app.routes.ts.
  path: string | null;
  // This is optional qurey string for the link(top-rated), e.g. { view: 'new' } goes to /top-rated?view=new
  // the top rated page reads it and sets its filters from it
  queryParams?: Record<string, string>;
}

export interface NavGroup {
  id: MenuName;
  label: string;
  links: NavLink[];
}