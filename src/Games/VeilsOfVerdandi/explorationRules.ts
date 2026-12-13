import {IGame} from "./interfaces/game";
import {ICompiledLocation, ILocation} from "./interfaces/location";
import {descriptionSelector, setTimeStyling} from "./sharedFunctions";
import {IItem} from "./interfaces/item";
import {IEnemy} from "./interfaces/enemy";
import {IDestination} from "./interfaces/destination";
import {IAction} from "./interfaces/action";
import {equals, IExplorationRules} from "storyScript";
import {Spectre} from "./enemies/Spectre";
import {Bandit} from "./enemies/Bandit";
import {Brownbear} from "./enemies/Brownbear";
import {ShadowDog} from "./enemies/ShadowDog";
import {Wolf} from "./enemies/Wolf";
import {Rest, RestDay, RestNight} from "./actions/Rest";
import nightDescription from './locations/NightDescription.html?raw';
import {Fisherman} from "./locations/Beach/Fisherman";
import {SmallBoat} from "./items/SmallBoat";
import {Beach} from "./locations/Beach/Beach";
import {OceanShrine} from "./locations/Sea/OceanShrine";
import {SecretCove} from "./locations/CentralForest/SecretCove";

const dayPartLength = 4;

const dayEncounters = <[() => IEnemy][]>[
    [Bandit],
    [Bandit],
    [Bandit, Bandit],
    [Brownbear],
    [Wolf],
    [Wolf],
    [Wolf, Wolf]
];

const nightEncounters = <[() => IEnemy][]>[
    [Spectre],
    [Spectre],
    [Spectre],
    [ShadowDog],
    [ShadowDog],
    [ShadowDog],
    [ShadowDog]
];

let dayEncounterPile = [];
let nightEncounterPile = [];

// Taken from https://stackoverflow.com/questions/2450954/how-to-randomize-shuffle-a-javascript-array
function shuffle(encounters: [() => IEnemy][]): [() => IEnemy][] {
    const array = [...encounters];

    let currentIndex = array.length;

    // While there remain elements to shuffle...
    while (currentIndex != 0) {

        // Pick a remaining element...
        let randomIndex = Math.floor(Math.random() * currentIndex);
        currentIndex--;

        // And swap it with the current element.
        [array[currentIndex], array[randomIndex]] = [
            array[randomIndex], array[currentIndex]];
    }

    return array;
}

export const backToForestText = 'To the forest';

export const hotSpotProperties = <ILocation>{
    isHotspot: true,
    actions: <[string, IAction][]>[
        [RestDay, {
            ...Rest(),
            confirmationText: 'Are you sure you want to rest now? You can only rest once during the day, and your enemies also have time to recover!',
            activeDay: true,

        }],
        [RestNight, {
            ...Rest(),
            confirmationText: 'Are you sure you want to rest now? You can only rest once during the night, and your enemies also have time to recover!',
            activeNight: true
        }],
    ],
    enterEvents: [[
        'Night', (game: IGame): boolean => {
            if (game.worldProperties.isNight) {
                game.currentLocation.description = nightDescription;

                Object.keys(game.locations).forEach(k => {
                    const location = game.locations[k];

                    if (!location.isHotspot) {
                        return;
                    }

                    const event = location.enterEvents?.find(a => a[0] === 'Night')?.[0];

                    if (event) {
                        location.enterEvents.delete(event);
                    }
                });
            }

            // Don't delete the event when the location is visited during the day. Return true
            // at night too, as the event is deleted by the code already.
            return true;
        }]]
};

let idleTimeOut: ReturnType<typeof setTimeout> | undefined = null;

function setIdleTimeout(game: IGame) {
    clearTimeout(idleTimeOut);
    const timeout = Math.round((Math.random() * (15) + 5) * 1000);

    idleTimeOut = setTimeout(() => {
        game.currentLocation.persons
            .filter(p => !p.inactive)
            .forEach(p => {
                game.commands.cue('idle', p);
                setIdleTimeout(game);
            });
    }, timeout);
}

export const explorationRules = <IExplorationRules>{
    enterLocation: (game: IGame, location: ICompiledLocation, previousLocationId?: string, travel?: boolean): void => {
        if (!location) {
            return;
        }

        if (!dayEncounterPile.length) {
            dayEncounterPile = shuffle(dayEncounters);
        }

        if (!nightEncounterPile.length) {
            nightEncounterPile = shuffle(nightEncounters);
        }

        updateTime(game, travel);
        location.persons?.forEach(person => person.inactive = !isEntityActive(game, person));
        location.enemies?.forEach(enemy => enemy.inactive = !isEntityActive(game, enemy));
        location.items?.forEach(item => item.inactive = !isEntityActive(game, item));
        location.destinations?.forEach(destination => destination.inactive = !isEntityActive(game, destination));
        location.actions?.forEach(([_, v]) => v.inactive = !isEntityActive(game, v));

        if (location.isHotspot) {
            if (!location.hotSpotCleared && !location.enemies.length) {
                const encounterPile = game.worldProperties.isDay ? dayEncounterPile : nightEncounterPile;
                const hotSpotEncounter = encounterPile.pop();
                hotSpotEncounter.forEach(e => location.enemies.add(e));
            }
        }

        game.currentLocation.descriptionSelector = descriptionSelector;

        if (game.currentLocation.persons.filter(p => !p.inactive).length > 0) {
            setIdleTimeout(game);
        }
    },

    leaveLocation: (game: IGame, location: ICompiledLocation, newLocationId: string) => {
        if (!location) {
            return;
        }

        clearTimeout(idleTimeOut);
        idleTimeOut = null;

        const character = game.party.characters.get(c => c.items.get(SmallBoat)) || game.activeCharacter;
        const boat = character?.items.get(SmallBoat) || location.items.get(SmallBoat);

        if (!boat) {
            return;
        }

        let drop = false;
        let pickup = false;

        if (equals(location, Fisherman)) {
            if (equals(newLocationId, Beach)) {
                drop = true;
            } else {
                pickup = true;
            }
        }

        if (equals(location, SecretCove)) {
            if (equals(newLocationId, OceanShrine)) {
                pickup = true;
            } else {
                drop = true;
            }
        }

        if (drop) {
            location.items.add(boat);
            character.items.delete(boat);
        } else if (pickup && location.items.get(boat)) {
            character.items.add(boat);
            location.items.delete(boat);
        }
    },

    descriptionSelector: descriptionSelector
}

function updateTime(game: IGame, travel?: boolean): void {
    if (travel && game.currentLocation.isHotspot) {
        if (typeof game.worldProperties.isDay === 'undefined') {
            game.worldProperties.isDay = true;
            game.worldProperties.isNight = false;
        }

        game.worldProperties.travelCounter ??= 0;
        game.worldProperties.travelCounter++;
        const duskDawn = game.worldProperties.travelCounter % dayPartLength === 0;

        if (duskDawn) {
            game.worldProperties.isDay = !game.worldProperties.isDay;

            if (game.worldProperties.isDay) {
                game.worldProperties.currentDay++;
            }

            game.worldProperties.isNight = !game.worldProperties.isNight;
        }

        game.worldProperties.timeOfDay = game.worldProperties.isDay ? 'day' : 'night';
        setTimeStyling(game);
    }
}

function isEntityActive(game: IGame, entity: IItem | IEnemy | IDestination | IAction): boolean {
    if ((entity as IDestination).hidden) {
        return false;
    }

    if (entity.activeNight === undefined && entity.activeDay === undefined) {
        return true;
    } else if (!entity.activeNight && !entity.activeDay) {
        return false;
    }

    return (entity.activeNight && game.worldProperties.isNight) || (entity.activeDay && game.worldProperties.isDay);
}