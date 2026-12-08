import {IEnemy, IEnemyAttack} from "./enemy";
import {Character} from "../character";
import {IActor as StoryScriptActor} from "storyScript";
import {IEffect} from "./effect";

export interface IActor extends StoryScriptActor {
    participant: IEnemy | Character;
    attack?: IEnemyAttack;
    attackIndex?: number;
    combatSpeed?: number;
    effects?: IEffect[];
}