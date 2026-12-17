# GameApp

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## The Application's Purpose
The purpose of the application is to provide users with a web application that allows them to browse games, add games to their own collection, and write reviews.
## Features
- User Authentication
- Searching & Filtering Games
- Viewing Game & Developer Detail
- Writing User Reviews For Games
- Viewing Newest/Top Rated Game 
- Adding Games to User Game Library
- Updating User Profile

## Technologies Used
- Angular
- Angular CLI (to generate, serve, build, and test the application)
- TypeScript
- HTML5
- CSS3 (or SCSS)
- Angular Router
- Angular HttpClient
- Angular Forms (Reactive Forms)
- RxJS
- Node.js + npm
- Git
- GitHub
- Tailwind
- Vitest test runner

## Project Architecture
This is a front-end application only, so all user and and review information is persisted through browser localStorage. Hashing is used for sensitive info, and shared services handle retrieving information both from the external API (rawg-api.service, game-lookup.service) and from localStorage tables (auth.service, review.service).

All API calls and logic is done through a RAWG API service(rawg-api.service.ts) which is then injected into specific Angular component that would required an API to get the data it needs to populate its view. 

## API
The RAWG API was used for all game related informations. More information about the API can be found in https://api.rawg.io/docs/.

## Configuration Process
Both RAWG API based-URL and API Keys are configured in the api.config.ts that has to be created. The file api.config.example.ts shows an example of how api.config.ts should look like with the user replacing the api_key field value with their own API key. An API Key interceptor was also made so that the API key is automatically added a specifc API endpoint request is sent out from our RAWG API service using the based-URL. 

## Setup and Run Instructions
### 1. Prerequisites
Make sure you have the following installed:
- Node.js – JavaScript runtime.
- npm – Package manager (usually included with Node.js).
- Angular CLI – Angular's command-line interface.

### 2. Install Dependencies
Install the project's required dependencies by running:
```bash
npm install
```

### 3. Acquire RAWG API Key
Create an account at https://rawg.io/ to request for a free API key(20000 request limit) 

### 4. API configuration
1. Navigate to /src/app/core/config
2. Create an api.config.ts file
3. Copy the content from api.config.example.ts to api.config.ts
4. Add your API key to the RAWG_CONFIG api_key field

### 5. Run Application
To run the application, run:
```bash
ng serve
```  

## Test instructions
To run tests, run:
```bash
ng test
```  

## User Stories
### Authentication

1. As a user, I want to log into the application so that I can access protected features.
2. As a user, I want to log out so that my session ends securely.
3. As a user, I want my login state to persist while I continue using the application.
4. As a new user, I want to be told right away if the username I picked is taken so that I can choose another before submitting.
5. As a user, I want my password stored securely so that it can't be read from my browser.
6. As a user, I want my favourites, collections, and reviews saved to my account so that they're still there after I log out and back in.
7. As a user, I want to be taken back to the page I was trying to open after I log in so that I don't have to find it again.

### Landing Page:

8. As a user, I want to search for games from a prominent search bar on the home page.
9. As a user, I want to see a "Top of the month" row of recently released, popular games so that I can see what's trending.
10. As a user, I want to see a "New releases" row so that I can find the latest games.
11. As a user, I want my own library to appear on the home page so that I can get back to my games quickly.
12. As a logged-out user, I want the library row to prompt me to log in so that I know how to start building a library.
13. As a user, I want to click a row's heading to open its full page so that I can see more than the first few games.
14. As a user, I want a game to display limited information until I hover or click to see more details.
15. As a user, I want each row to show placeholders while loading, and a clear message if it fails or is empty, so that I always know what's happening.

### For the top rated page: 

16. As a user, I should be able to filter the top rated games by past week, past month, past year, a specific year, or all time, using a dropdown. Picking a specific year also shows a Game of the Year banner with that year's top game.
17. As a user, when I click on a  game I should be redirected to the game's detail page. 
18. As a user, I should be able to filter by genre within any of those time ranges, including a specific year.
19. As a user, I should be able to filter the top rated “new” (will pull data back to 1 year at max to get “new” data)  games by weekly and monthly(no yearly cause that would not make sense). 
20. As a user, I want to be given details on the description of the game, if possible why it was that it was at it current ranking(maybe a url to support it current rankings)
21. As a user, I want to be able to view games by 10 amounts on a single page load and 
should be able to go to other pages for rankings past 10, for example: page 1-> 1 to 10, page 2 -> 11 to 20. 
22. As a user, I want to filter the top rated games by platform ( PC, Xbox, PlayStation, Nintendo). 
23. As a user, I want to see a loading screen while the rankings are being computed and also try the button again if it fails for some reason. 
24. As a user, I want the game to be shown in rectangular spaces enough to fill relevant info of the game and also showing the ranking of the game, it should take up all of the horizontal space for each game. 
25. As a user, I should be given a message for games that filter inputs that have no results. 
26. As a user, I want  a button to add a game to my library page since due to the rankings of the game or other info. 

### Navigation

27. As a user, I want to navigate between pages without refreshing the browser.
28. As a user, I want protected pages to require authentication before they can be viewed.

### External API

29. As a user, I want to view information retrieved from an external API.
30. As a user, I want the application to indicate when data is loading.
31. As a user, I want to receive meaningful feedback if the API cannot be reached.

### Search and Filtering

32. As a user, I want to search available game data.
33. As a user, I want to filter the displayed game search results by released year, genre, and platform.
34. As a user, I want to view detailed information about an individual game.
35. As a user, I want to be able to search developer results alongside game results
36. As a user, I want to view detailed information about an individual developer

### Details and Reviews

37. As a user, I want to be able to view game details such as the name, rating, released date, developer, genre, platform, and description.
38. As a user, I want be able to navigate from the game detail page to the developer detail page by clicking on the developers displayed in game detail
39. As a user, I want to be able to write a review on the game detail page.
40. As a user, I want be able to edit or delete an existing review I wrote.
41. As a user, I want to be able to view all reviews written for a specific game from all users including me. 
42. As a user, I want be able to view developer details such as name, number of games they developed, slug, description, and list of games they've made.
43. As a user, I want to be navigated to the game detail page when I click on any of the game listed on the developer detail page. 

### Profile

44. As a user, I want to be able to view my profile in a profile page.
45. As a user, I want to be able to view profile details such as my name, username, my game collections, and all reviews written by me.
46. As a user, I want be able to update my profile information such as name, username, and password.
47. As a user, I want be able to to navigate to the game detail page my review is for. 
48. As a user, I want to be able to navigate to my library game collection by clicking on a specific collection on my profile. 
49. As a user, I want to see my username and a log out option in the navigation when logged in, and a log in button when logged out, so that I always know my status.
50. As a user, I want my library and login to stay in sync across browser tabs so that a change in one tab shows up in the others.
51. As a user, I want my collections and reviews to stay with me when I change my username so that I don't lose anything.
52. As a user, I want to be asked for my current password before I set a new one so that no one else can change it from my open session.

### Library and Collections

53. As a logged-in user, I want a Favourites row at the top of my library so that my best-loved games are always easy to find.
54. As a logged-in user, I want to pick one of my collections (or "All") from a dropdown so that I can browse a single list at a time.
55. As a logged-in user, I want to filter my library by release year, genre, and platform so that I can find a specific game in a large collection.
56. As a logged-in user, I want to create a new collection from the library page so that I can organise my games without searching for a game first.
57. As a logged-in user, I want an easy to understand message when my library is empty, or when a filter matches nothing, so that I know what to do next.
58. As a logged-in user, I want to add a game to one of my collections from a menu so that I can organise games my own way.
59. As a logged-in user, I want to see which collections already contain a game, and click one to remove it, so that I can manage collections from anywhere the game appears.
60. As a logged-out user, I don't want to see favourite or collection buttons so that I'm not offered actions I can't use.


### User Experience

61. As a user, I want the application to display information in a clean and organized layout.
62. As a user, I want forms to validate my input before submission.
63. As a user, I want the application to work across different screen sizes.
64. As a user, I want meaningful error messages whenever something goes wrong.
65. As a logged-in user, I want to mark a game as a favourite with a star so that I can find it again easily.


## Known Limitations
The known limitation of the RAWG API is the way it counts ratings for the highest rated games. RAWG sorts by a game's plain average rating, so an unknown game with only a handful of votes can easily outrank a well known game with thousands of ratings and a slightly lower average. A single 5.0 from three players would beat a 4.6 from several thousand, which makes the "top rated" list unfair and not very useful.

To keep the rankings fair, I weighted the ratings using the same idea as IMDb's formula for its Top 250 movies and adapted it for games. The score pulls each game's rating toward the average rating of all the games in the pool, and the fewer votes a game has, the stronger that pull. A game only keeps a high score if many players agree on it. The number of votes needed before a game's own rating counts more than the pool average is based on the median vote count of the pool, so it adjusts itself. A pool of famous games asks for many votes, and a pool of last week's releases asks for few. Games with no ratings are left out because they can't be "top rated". A link explaining the formula is included in the codebase.

Here is the formula: score = (votes × rating + m × poolAverage) / (votes + m)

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