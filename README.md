# GameApp

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.


User stores
 For the top rated page: 
 
1. As a user, I should be able to filter the top rated games by past week, past month, past year, a specific year, or all time, using a dropdown. Picking a specific year also shows a Game of the Year banner with that year's top game.
2. As a user, when I click on a  game I should be redirected to the game's detail page. 
3. As a user, I should be able to filter by genre within any of those time ranges, including a specific year.
4. As a user, I should be able to filter the top rated “new” (will pull data back to 1 year at max to get “new” data)  games by weekly and monthly(no yearly cause that would not make sense). 
5. As a user, I want to be given details on the description of the game, if possible why it was that it was at it current ranking(maybe a url to support it current rankings)
6. As a user, I want to be able to view games by 10 amounts on a single page load and 
should be able to go to other pages for rankings past 10, for example: page 1-> 1 to 10, page 2 -> 11 to 20. 
7. As a user, I want to filter the top rated games by platform ( PC, Xbox, PlayStation, Nintendo). 
8. As a user, I want to see a loading screen while the rankings are being computed and also try the button again if it fails for some reason. 
9. As a user, I want the game to be shown in rectangular spaces enough to fill relevant info of the game and also showing the ranking of the game, it should take up all of the horizontal space for each game. 
10. As a user, I should be given a message for games that filter inputs that have no results. 
11. As a user, I want  a button to add a game to my library page since due to the rankings of the game or other info. 


From the project descpition if needed

Authentication
1. As a user, I want to log into the application so that I can access protected features.
2. As a user, I want to log out so that my session ends securely.
3. As a user, I want my login state to persist while I continue using the application.

Navigation

4. As a user, I want to navigate between pages without refreshing the browser.
5. As a user, I want protected pages to require authentication before they can be viewed.

External API

6. As a user, I want to view information retrieved from an external API.
7. As a user, I want the application to indicate when data is loading.
8. As a user, I want to receive meaningful feedback if the API cannot be reached.

Search and Filtering

9. As a user, I want to search available data.
10. As a user, I want to filter the displayed results.
11. As a user, I want to view detailed information about an individual item.

User Experience

12. As a user, I want the application to display information in a clean and organized layout.
13. As a user, I want forms to validate my input before submission.
14. As a user, I want the application to work across different screen sizes.
15. As a user, I want meaningful error messages whenever something goes wrong.
