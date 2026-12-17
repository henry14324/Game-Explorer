import { describe, expect, it } from "vitest";
import { RawgGame } from "../../../core/models/game.model";
import { toRankedGame } from "./ranked-game";

// Builds a RAWG game with defaults that kind of make sense
// The cast keeps the test independent of every optional field on RawgGame, this only fills in what toRankedGame reads
function rawgGame(overrides: Record<string, unknown> = {}): RawgGame {
  return {
    id: 1,
    name: 'Hades',
    background_image: 'https://img.test/hades.jpg',
    released: '2020-09-17',
    genres: [{ name: 'Action' }, { name: 'Roguelike' }],
    platforms: [{ platform: { name: 'PC (Windows)' } }],
    parent_platforms: [{ platform: { name: 'PC' } }, { platform: { name: 'Nintendo' } }],
    rating: 4.56,
    ratings_count: 12345,
    metacritic: 93,
    ...overrides,
  } as unknown as RawgGame;
}

describe('toRankedGame', () => {
    it('maps RAWG field names to the names the components use', () => {
        expect(toRankedGame(rawgGame())).toEqual({
            id: 1,
            title: 'Hades',
            imageUrl: 'https://img.test/hades.jpg',
            released: '2020-09-17',
            genres: ['Action', 'Roguelike'],
            platforms: ['PC', 'Nintendo'],
            rating: 4.56,
            ratingsCount: 12345,
            metacritic: 93,
            description: null,
        });
    });

    describe('description', () => {
        it('is null when no description is passed in, because the list response has none', () => {
        expect(toRankedGame(rawgGame()).description).toBeNull();
        });

        it('uses the description the page passes in', () => {
        expect(toRankedGame(rawgGame(), 'Battle out of hell.').description).toBe('Battle out of hell.');
        });

        it('keeps an explicit null description', () => {
        expect(toRankedGame(rawgGame(), null).description).toBeNull();
        });
    });

    it('prefers platform families over specific platforms', () => {
        expect(toRankedGame(rawgGame()).platforms).toEqual(['PC', 'Nintendo']);
    });

    it('falls back to specific platforms when the families are empty', () => {
        expect(toRankedGame(rawgGame({ parent_platforms: [] })).platforms).toEqual(['PC (Windows)']);
    });

    it('falls back to specific platforms when the families are missing', () => {
        expect(toRankedGame(rawgGame({ parent_platforms: undefined })).platforms).toEqual(['PC (Windows)']);
    });

    it('returns no platforms when both lists are missing', () => {
        expect(toRankedGame(rawgGame({ parent_platforms: undefined, platforms: undefined })).platforms).toEqual([]);
    });


    it('returns no genres when the genre list is missing', () => {
        expect(toRankedGame(rawgGame({ genres: undefined})).genres).toEqual([]);
    });

    it('turns a missing ratings count into 0', () => {
        expect(toRankedGame(rawgGame({ ratings_count: undefined })).ratingsCount).toBe(0);
        expect(toRankedGame(rawgGame({ ratings_count: null })).ratingsCount).toBe(0);
    });

    it('keeps null for the image, release date and metacritic score', () => {
        const result = toRankedGame(rawgGame({ background_image: null, released: null, metacritic: null}));
        expect(result.imageUrl).toBeNull();
        expect(result.released).toBeNull();
        expect(result.metacritic).toBeNull();
    });

});
 