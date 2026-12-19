import { Enemy, IGame } from '../types';
import {ClassType} from "../classType";
import {Constants} from "src/Games/VeilsOfVerdandi/constants";
import description from './Octopus.html?raw';

export function Octopus() {
    return Enemy({
        name: 'Giant Octopus',
        description: description,
        hitpoints: 25,
        defence: 2,
        currency: 10,
        attacks: [
            {
                damage: '1d6',
                speed: 5,
                attackPriority: [
                    [ClassType.Rogue, [1, 2, 3, 4]],
                    [ClassType.Warrior, [5, 6]]]
            },
            {
                damage: '1d6',
                speed: 7,
                attackPriority: [
                    [ClassType.Rogue, [1, 2, 3, 4]],
                    [ClassType.Warrior, [5, 6]]]
            },
            {
                damage: '1d6',
                speed: 9,
                attackPriority: [
                    [ClassType.Warrior, [1, 2, 3, 4]],
                    [ClassType.Rogue, [5, 6]]]
            }
        ],
        activeDay: false,
        activeNight: false,
        onDefeat: (game: IGame) => {
            game.currentLocation.actions.clear();
        },
        cues: {
            attack: {
                animation: {
                    sheet: 'enemies/octopus_attack.png',
                    dimensions: 192,
                    iterations: 1
                },
                sound: ''
            }
        }
    });
}