import {IEnemyAttack} from "./interfaces/enemy";
import {Character} from "./character";
import {equals, format, ICombatRules, TargetType} from "storyScript";
import {check, descriptionSelector, getTopWeapon} from "./sharedFunctions";
import {ICombatTurn} from "./interfaces/combatTurn";
import {ClassType} from "./classType";
import {IActor, ICombatSetup, IEffect, IEnemy, IGame, IGroupableItem, IItem} from "./types";
import {Constants} from "./constants";
import {MagicRing} from "./items/MagicRing";

export const damageSpecial = async (game: IGame, enemy: IEnemy, character: Character, property: string, checkDifficulty?: number): Promise<void> => {
    if (!checkDifficulty || !check(game, checkDifficulty)) {
        character[property] = true;
        await game.commands.playMediaEffect('special', enemy);
        game.logToCombatLog(`${character.name} is ${property} by the ${enemy.name}\`s attack!`)
    }
};

export const specialDamage = (game: IGame, enemy: IEnemy, damage: number, enemyType: (() => IEnemy), bonus: string, damageType: string) => {
    if (equals(enemy, enemyType)) {
        const additionalDamage = game.helpers.rollDice(bonus);
        let extraDamage = damage < 0 ? Math.max(additionalDamage + damage, 0) : additionalDamage;

        if (extraDamage > 0) {
            enemy.currentHitpoints = Math.max(enemy.currentHitpoints - extraDamage, 0);
        }

        return {
            extraDamage: extraDamage,
            text: `The ${damageType} does an additional ${extraDamage} to the ${enemy.name}!`
        };
    }

    return {};
}

export const combatRules = <ICombatRules>{
    isTargeted(game: IGame, participant: Character) {
        const enemyNames = (<ICombatSetup>game.combat).enemyTargets?.filter(t => t.length === 2 && t[1].find(e => e === participant));
        let result = '';

        if (enemyNames?.length > 0) {
            enemyNames.forEach((t, i) => result += i > 0 ? ` and ${t[0].name}` : t[0].name);
            result = `${participant.name} is targeted by ${result}!`;
        }

        return result;
    },

    initCombat(game: IGame) {
        game.party.characters.forEach(c => {
            // Reset all combat-specific states.
            c.defenseBonus = 0;
            c.spellDefence = 0;
            c.frightened = false;
            c.frozen = false;
            c.confused = false;
            c.items.forEach(i => delete i.selectable);

            Object.keys(c.equipment).forEach(k => {
                const item = <IItem>c.equipment[k];

                if (item?.selectable !== undefined) {
                    delete item.selectable;
                }
            });
        });
    },

    initCombatRound: (game: IGame, combatSetup: ICombatSetup): void => {
        if (!combatSetup.enemies.length) {
            return;
        }

        setEffects(combatSetup);

        if (combatSetup.round > 1) {
            getEnemyTargets(game, combatSetup);
        }

        if (useBows(combatSetup)) {
            filterWeapons(combatSetup, (s, c, i) => i.ranged);
            combatSetup.noActionText = 'No bow';

        } else {
            filterWeapons(combatSetup, (s, c, i) => !s.enemyTargets.find(t => t[1].find(e => e === c)) || !i.ranged);
        }

        combatSetup.roundHeader = combatSetup.round === 1 ? 'Archery round' : combatSetup.roundHeader;
    },

    fight: async (game: IGame, combatSetup: ICombatSetup): Promise<void> => {
        game.combatLog = [];
        const orderedParticipants = await getOrderedParticipants(game, combatSetup);

        for (let i in orderedParticipants) {
            const entry = orderedParticipants[i];
            const enemy = (<any>entry.participant).type === 'enemy' ? <IEnemy>entry.participant : undefined;
            const character = typeof enemy === 'undefined' ? <Character>entry.participant : undefined;

            if (character) {
                const setupEntry = combatSetup.find(e => e.character === character);

                if (!setupEntry.item) {
                    continue;
                }

                await executeCharacterTurn(game, setupEntry);

                if (await checkCombatWin(game, combatSetup, setupEntry)) {
                    return;
                }

                continue;
            }

            if (useBows(combatSetup)) {
                continue;
            }

            const enemyTarget = combatSetup.enemyTargets.find(e => e[0] === enemy)[1][entry.attackIndex];
            await executeEnemyTurn(game, combatSetup, enemy, entry.attack, enemyTarget);
        }

        //game.combatLog.reverse();
    },

    itemIsSelectable: (game: IGame, item: any) => {
        if (item.recharging) {
            item.recharging = item.recharging > 1 ? --item.recharging : undefined;
            return !item.recharging;
        }

        return item.selectable;
    }
}

function setEffects(combatSetup: ICombatSetup): void {
    combatSetup.enemies.forEach(e => e.effects = buildEffectArray(e));
    combatSetup.characters.forEach(c => c.effects = buildEffectArray(c));
}

function buildEffectArray(participant: IEnemy | Character): { name: string, description: string }[] {
    const effects: IEffect[] = [];

    if (participant.frozen) {
        effects.push({name: 'Frozen', description: Constants.CombatEffects['Frozen']});
    }

    if (participant.frightened) {
        effects.push({name: 'Frightened', description: Constants.CombatEffects['Frightened']});
    }

    if (participant.confused) {
        effects.push({name: 'Confused', description: Constants.CombatEffects['Confused']});
    }

    if ((participant as Character).defenseBonus) {
        effects.push({name: 'Force Field', description: Constants.CombatEffects['Force Field']});
    }

    if ((participant as Character).spellDefence) {
        effects.push({name: 'Magic Shield', description: Constants.CombatEffects['Magic Shield']});
    }

    return effects;
}

async function getOrderedParticipants(game: IGame, combatSetup: ICombatSetup): Promise<IActor[]> {
    // First, determine the order of the round.
    const enemyTurns = <IActor[]>[];

    combatSetup.enemies.forEach(e => {
        e.attacks.forEach((a, i) => {
            enemyTurns.add({participant: e, attack: a, attackIndex: i} as any);
        });
    })

    const participants = combatSetup.characters.filter(c => c.currentHitpoints > 0).map(c => {
        return <IActor>{participant: c, attack: undefined};
    }).concat(enemyTurns);

    participants.sort((a, b) => {
        a.combatSpeed = getCombatSpeed(a, combatSetup) ?? 0;
        b.combatSpeed = getCombatSpeed(b, combatSetup) ?? 0;
        return a.combatSpeed - b.combatSpeed;
    });

    // Frozen lasts only one turn, delete it after determining the combat order.
    participants.forEach(p => delete p.participant.frozen);

    if (combatSetup.round > 1) {
        game.logToCombatLog('Combat order: ' + participants.reduce((c: string, p, i: number, a) => {
            if (p.combatSpeed === 0) {
                return c;
            }

            const separator = a.length === i + 1 ? ').' : '), ';
            return c + p.participant.name + ' (speed ' + p.combatSpeed + separator;
        }, ''));

        await game.commands.delay(Constants.standardDelay * 2);
    }

    return participants;
}

function getEnemyTargets(game: IGame, combatSetup: ICombatSetup) {
    const enemyTargets: [IEnemy, Character[]][] = [];

    combatSetup.enemies.forEach(e => {
        const targets = <Character[]>[];

        e.attacks.forEach(a => {
            // Determine the enemy target using the enemy's attack priority.
            const potentialTargets = combatSetup.characters.filter(c => c.currentHitpoints > 0);
            const enemyAttackPriorityRoll = game.helpers.rollDice('1d6');
            let enemyTargetType = a.attackPriority?.find(a => a[1].indexOf(enemyAttackPriorityRoll) > -1)[0];
            let enemyTarget = enemyTargetType ? potentialTargets.find(t => t.class.name === enemyTargetType) : null;

            // If no target is found using the attack priority, pick one at random.
            if (!enemyTarget) {
                const targetDie = `1d${potentialTargets.length}`;
                enemyTarget = potentialTargets[game.helpers.rollDice(targetDie) - 1];
            }

            targets.push(enemyTarget);
        });

        enemyTargets.push([e, targets]);
    });

    combatSetup.enemyTargets = enemyTargets;
}

async function executeCharacterTurn(game: IGame, turn: ICombatTurn) {
    if (!turn.target || turn.character.currentHitpoints <= 0 || (turn.item.targetType === TargetType.Enemy && turn.target.currentHitpoints <= 0)) {
        return;
    }

    if (turn.item.use) {
        await turn.item.use(game, turn.character, turn.item, turn.target);
        await game.commands.cue('use', turn.item, turn.target);
        //await game.commands.playMediaEffect('use', turn.item, turn.target);

        if (turn.item.recharge) {
            (<any>turn.item).recharging = turn.item.recharge;
            turn.item.selectable = false;
        }
    } else if (turn.item.targetType === TargetType.Enemy) {
        const groupable = <IGroupableItem>turn.item;
        const attacks = groupable?.members?.length > 0 ? 2 : 1;

        for (let a = 0; a < attacks; a++) {
            const item = a === 0 ? turn.item : groupable.members[a - 1] as IItem;
            let totalDamage = 0;
            let combatText = format(item.attackText, [turn.character.name]);
            let weaponDamage = game.helpers.rollDice(item.damage) + game.helpers.calculateBonus(turn.character, 'damageBonus');
            weaponDamage = turn.character.confused ? Math.ceil(weaponDamage / 2) : weaponDamage;
            const damageAfterDefence = weaponDamage - (turn.target.defence ?? 0);
            totalDamage = Math.max(0, damageAfterDefence);
            const specialDamage = item.damageSpecial?.(game, turn.target, damageAfterDefence);

            if (combatText) {
                game.logToCombatLog(combatText + '.');
            }

            await game.commands.cue('attack', item, turn.target);
            //await game.commands.playMediaEffect('attack', item);

            if (totalDamage + (specialDamage?.extraDamage ?? 0) <= 0) {
                await game.commands.playMediaEffect('miss', item);
                game.logToCombatLog(`${turn.character.name} misses ${turn.target.name}!`);
                continue;
            }

            turn.target.currentHitpoints = Math.max(0, turn.target.currentHitpoints - totalDamage);
            await game.commands.playMediaEffect('hit', item, turn.target);
            game.logToCombatLog(`${turn.character.name} does ${totalDamage} damage to ${turn.target.name}!`);

            if (specialDamage?.text) {
                await game.commands.playMediaEffect('special', item, turn.target);
                game.logToCombatLog(specialDamage.text);
            }
        }

        // Confusion lasts only one turn.
        turn.character.confused = false;
    }
}

async function executeEnemyTurn(game: IGame, combatSetup: ICombatSetup, enemy: IEnemy, enemyAttack: IEnemyAttack, target: Character): Promise<void> {
    if (enemy.currentHitpoints <= 0 || target.currentHitpoints <= 0) {
        return;
    }

    let characterDefense: number;

    if (enemyAttack.isMagic) {
        characterDefense = target.spellDefence;
    } else {
        characterDefense = game.helpers.calculateBonus(target, 'defense') + target.defenseBonus;
        characterDefense = target.frightened ? Math.min(1, characterDefense - 1) : characterDefense;
    }

    game.logToCombatLog(`${enemy.name} attacks ${target.name}!`);

    await game.commands.cue('attack', enemy, target);
    //await game.commands.playMediaEffect('attack', enemy, target);
    
    const enemyDamage = game.helpers.rollDice(enemyAttack.damage) + game.helpers.calculateBonus(enemy, 'damageBonus');
    let totalDamage = Math.max(0, enemyDamage - characterDefense);

    if (target.class.name === ClassType.Rogue && target.currentHitpoints / 2 <= totalDamage) {
        const character = combatSetup.find(t => t.character === target).character;
        const special = character.equipment.special;

        if ((special?.selectable || typeof special.selectable === 'undefined') && special.id.indexOf('dodge') > -1) {
            const avoidedDamage = Math.ceil(totalDamage * parseFloat(special.power));
            totalDamage = totalDamage - avoidedDamage;
            special.selectable = false;
            await game.commands.playMediaEffect('use', special, character);
            game.logToCombatLog(`${character.name} dodges ${avoidedDamage} damage!`);
        }
    }

    if (!totalDamage) {
        game.logToCombatLog(`${enemy.name} misses ${target.name}!`);
        return;
    }
    
    game.logToCombatLog(`${enemy.name} does ${totalDamage} damage to ${target.name}!`);

    if (enemyAttack.damageSpecial) {
        await enemyAttack.damageSpecial(game, enemy, target);
    }
    
    target.currentHitpoints = Math.max(0, target.currentHitpoints - totalDamage);
}

async function checkCombatWin(game: IGame, combatSetup: ICombatSetup, turn: ICombatTurn): Promise<boolean> {
    if (!turn.target) {
        return false;
    }

    if (turn.item.targetType == TargetType.Enemy && turn.target.currentHitpoints <= 0) {
        turn.targetDefeated = true;

        combatSetup.filter(t => t.target === turn.target && t !== turn).forEach(t => t.target = undefined);

        await game.commands.cue('defeat', turn.target);
        //await game.commands.playMediaEffect('defeat', turn.target);
        game.logToCombatLog(`${turn.character.name} defeats ${turn.target.name}!`);

        if (!combatSetup.enemies.some(e => e.currentHitpoints > 0)) {
            if (game.currentLocation.isHotspot) {
                game.currentLocation.hotSpotCleared = true;
                return true;
            }

            if (game.worldProperties.isDay) {
                game.currentLocation.encounterWonDay = true;
            } else {
                game.currentLocation.encounterWonNight = true;
            }

            game.delayedDescriptionChanges.push(() => {
                game.currentLocation.descriptionSelector = game.currentLocation.descriptions[descriptionSelector(game)];
            });

            return true;
        }
    }

    return false;
}

function useBows(combat: ICombatSetup): boolean {
    let useBows = false;

    if (combat.round === 1) {
        for (const turn of combat) {
            if (turn.itemsAvailable.filter(i => i.ranged).length > 0) {
                useBows = true;
                break;
            }
        }
    }

    return useBows;
}

function filterWeapons(combatSetup: ICombatSetup, filter: (combatSetup: ICombatSetup, character: Character, item: IItem) => boolean): void {
    combatSetup.forEach(c => {
        c.itemsAvailable.forEach((i: any) => {
            if (i.id.indexOf('powerattack') > -1) {
                i.speed = getTopWeapon(c.character)?.speed || 0;
            }
        });

        const selectedItem = c.item;
        c.itemsAvailable = c.itemsAvailable.filter(i => filter(combatSetup, c.character, i));
        c.item = c.itemsAvailable.find(i => i === selectedItem) ?? c.itemsAvailable[0];

        if (!c.item) {
            c.targetsAvailable = [];
            c.target = null;
        }

        if (combatSetup.round > 1 && c.previousItem !== c.item) {
            if (c.character.class.name !== ClassType.Wizard) {
                c.item = getTopWeapon(c.character);
            } else {
                c.item = c.itemsAvailable.filter((i: any) => !i.recharging && i.targetType === TargetType.Enemy).sort((a, b) => a.name.localeCompare(b.name))[0];
            }
        }
    });
}

function getCombatSpeed(entry: IActor, combatSetup: ICombatSetup): number {
    let baseSpeed = entry.participant.frozen ? 3 : 0;

    if ((<any>entry.participant).type === 'enemy') {
        return baseSpeed + entry.attack.speed;
    } else {
        const setupEntry = combatSetup.find(e => e.character === entry.participant);

        // When using double daggers, the attack speed is 5 instead of three.
        if ((<IGroupableItem>setupEntry.item)?.members?.length > 0) {
            baseSpeed += 2;
        }

        // When the Wizard has the magic ring, spell casting is faster
        let wizard = (<Character>entry.participant).class?.name === ClassType.Wizard ? <Character>entry.participant : null;

        if (wizard && equals(wizard.equipment.rightRing, MagicRing)) {
            baseSpeed -= 1;
        }

        return setupEntry.item ? baseSpeed + setupEntry.item.speed : 0;
    }
}