using System;
using System.Collections.Generic;
using System.Linq;

namespace SchoolRpg
{
    public enum PartKind { Torso, Head, Arm, Leg }
    public enum Element { Physical, Fire, Spark, Frost }
    public enum Skill { Strike, Elemental, GuardHead, GuardTorso, Team, Recover, Poison }

    public sealed class Part
    {
        public readonly PartKind Kind;
        public readonly int MaxHp;
        public int Hp;
        public readonly Element Weak;
        public bool Broken { get { return Hp <= 0; } }
        public Part(PartKind kind, int hp, Element weak)
        { Kind = kind; Hp = MaxHp = hp; Weak = weak; }
    }

    public sealed class Fighter
    {
        public readonly string Name;
        public readonly bool Enemy;
        public readonly int MaxHp, Attack, BaseSpeed, Armor, Spirit;
        public int Hp, PoisonTurns;
        public double Gauge = Battle.FullGauge;
        public PartKind? Guard;
        public readonly Element Element;
        public PartKind Telegraph = PartKind.Head;
        public readonly Part[] Parts;
        public bool Alive { get { return Hp > 0; } }
        public int Speed { get { return BaseSpeed - (Broken(PartKind.Leg) ? 30 : 0); } }
        public double Wait { get { return Battle.ActionValue(Gauge, Speed); } }

        public Fighter(string name, bool enemy, int hp, int attack, int speed, int armor, int spirit, Element element, params Part[] parts)
        {
            Name = name; Enemy = enemy; Hp = MaxHp = hp; Attack = attack; BaseSpeed = speed;
            Armor = armor; Spirit = spirit; Element = element; Parts = parts;
        }
        public bool Broken(PartKind kind) { return Parts.Any(p => p.Kind == kind && p.Broken); }
    }

    public sealed class Battle
    {
        public const double FullGauge = 10000;
        private const double Epsilon = 0.000001;
        private const int MaxEnemyTurns = 80;
        public readonly List<Fighter> Allies = new List<Fighter>();
        public readonly List<Fighter> Enemies = new List<Fighter>();
        public readonly List<string> Log = new List<string>();
        public Fighter Actor { get; private set; }
        public bool Done { get; private set; }
        public bool Victory { get; private set; }
        public bool BonusUsed { get; private set; }
        public double ElapsedAv { get; private set; }
        private readonly bool _team, _flame, _insight, _shelter;
        private int _recovery = 2;
        public int RecoveryRemaining { get { return _recovery; } }
        public bool TeamReady { get { return _team && Allies.Count(x => x.Alive) >= 2; } }
        public bool PoisonReady { get { return _insight; } }
        public bool FlameReady { get { return _flame; } }

        public Battle(Campaign campaign, Encounter encounter)
        {
            if (encounter == Encounter.None) throw new ArgumentOutOfRangeException(nameof(encounter));
            _flame = campaign.Links[0] >= 5;
            _insight = campaign.Links[1] >= 5;
            _shelter = campaign.Links[2] >= 5;
            int levelBonus = campaign.Level - 1;
            Allies.Add(new Fighter("Leader", false, 120 + levelBonus * 10, 30 + campaign.Strength * 3 + levelBonus * 2, 110, 6, 5, Element.Spark));
            var elements = new[] { Element.Fire, Element.Frost, Element.Spark, Element.Spark, Element.Physical,
                Element.Frost, Element.Fire, Element.Physical, Element.Spark };
            var hp = new[] { 85, 99, 87, 76, 112, 81, 79, 91, 101 };
            var atk = new[] { 21, 19, 24, 19, 20, 25, 21, 24, 18 };
            var spd = new[] { 98, 104, 110, 120, 91, 99, 115, 108, 95 };
            var armor = new[] { 5, 8, 5, 4, 9, 4, 5, 6, 8 };
            for (int i = 0; i < Campaign.CompanionCount && Allies.Count <= Campaign.MaxActive; i++)
                if (campaign.Party[i] && campaign.Bonds[i] >= Campaign.RecruitBond)
                    Allies.Add(new Fighter(Campaign.Names[i], false, hp[i] + campaign.ReserveXp[i] / 6,
                        atk[i] + campaign.ReserveXp[i] / 15, spd[i], armor[i], 6, elements[i]));
            _team = Enumerable.Range(0, Campaign.CompanionCount).Any(i => campaign.Party[i] && campaign.Bonds[i] >= 3);
            switch (encounter)
            {
                case Encounter.Scout:
                    Enemies.Add(Foe("Shade", 46, 14, 90, Element.Spark, false));
                    Enemies.Add(Foe("Wisp", 34, 12, 85, Element.Frost, false));
                    break;
                case Encounter.Patrol:
                    Enemies.Add(Foe("Glass Hound", 51, 15, 99, Element.Fire, false));
                    Enemies.Add(Foe("Lab Wisp", 34, 13, 88, Element.Frost, false));
                    break;
                case Encounter.Elite: Enemies.Add(Foe("Archive Sentinel", 108, 23, 100, Element.Spark, true)); break;
                case Encounter.FloorBoss: Enemies.Add(Foe("Hall Keeper", 162, 30, 105, Element.Fire, true)); break;
            }
            RunToPlayer();
        }

        public static double ActionValue(double gauge, int speed) { return Math.Max(0, gauge) / Math.Max(1, speed); }

        // As in ICN_EDU: advance uses the FULL gauge as its percentage base.
        public static void AdvanceGauge(Fighter target, int percent)
        {
            if (!target.Alive) return;
            target.Gauge = Math.Max(0, target.Gauge - FullGauge * Math.Max(0, Math.Min(100, percent)) / 100);
        }

        private static Fighter Foe(string name, int hp, int atk, int spd, Element weak, bool large)
        {
            var parts = new List<Part> { new Part(PartKind.Torso, hp, weak), new Part(PartKind.Arm, large ? 29 : 17, Element.Spark) };
            if (large)
            {
                parts.Add(new Part(PartKind.Head, 30, Element.Frost));
                parts.Add(new Part(PartKind.Leg, 28, Element.Fire));
            }
            return new Fighter(name, true, hp, atk, spd, large ? 8 : 4, large ? 7 : 3, Element.Physical, parts.ToArray());
        }

        public bool Use(Skill skill, Fighter target = null, PartKind part = PartKind.Torso)
        {
            if (Done || Actor == null || Actor.Enemy) return false;
            Fighter actor = Actor;
            if (skill == Skill.GuardHead || skill == Skill.GuardTorso)
            {
                actor.Guard = skill == Skill.GuardHead ? PartKind.Head : PartKind.Torso;
                Add(actor.Name + " guards " + actor.Guard + ".");
            }
            else if (skill == Skill.Recover)
            {
                if (_recovery <= 0 || actor.Hp == actor.MaxHp) return false;
                _recovery--; actor.Hp = Math.Min(actor.MaxHp, actor.Hp + 33);
                Add(actor.Name + " recovered HP.");
            }
            else
            {
                if (target == null || !Enemies.Contains(target) || !target.Alive) return false;
                if (skill == Skill.Team && !TeamReady || skill == Skill.Poison && !_insight) return false;
                var hit = target.Parts.FirstOrDefault(p => p.Kind == part && !p.Broken);
                if (hit == null) return false;
                var element = skill == Skill.Elemental
                    ? (actor == Allies[0] && _flame ? Element.Fire : actor.Element)
                    : (skill == Skill.Poison ? Element.Frost : Element.Physical);
                bool weak = element == hit.Weak;
                int defense = element == Element.Physical ? target.Armor : target.Spirit;
                int dmg = Math.Max(1, actor.Attack + (skill == Skill.Team ? 18 : 0) - defense);
                if (weak) dmg = (dmg * 3 + 1) / 2;
                // Torso is always targetable while the enemy lives. Other parts have independent HP.
                if (part == PartKind.Torso) target.Hp = Math.Max(0, target.Hp - dmg);
                else
                {
                    hit.Hp = Math.Max(0, hit.Hp - dmg);
                    target.Hp = Math.Max(0, target.Hp - Math.Max(1, dmg / 3));
                    if (hit.Broken) Add(target.Name + " " + hit.Kind + " broken!");
                }
                if (skill == Skill.Poison && target.Alive) target.PoisonTurns = 2;
                Add(actor.Name + " > " + target.Name + " " + part + ": " + dmg + (weak ? " (weak)" : ""));
                if (CheckEnd()) return true;
                if (weak && !BonusUsed) { BonusUsed = true; Add("One bonus action."); return true; }
            }
            actor.Gauge = FullGauge;
            Actor = null;
            RunToPlayer();
            return true;
        }

        private void RunToPlayer()
        {
            for (int i = 0; i < MaxEnemyTurns && !CheckEnd(); i++)
            {
                var live = Allies.Concat(Enemies).Where(x => x.Alive).ToArray();
                Fighter next = live.OrderBy(x => x.Wait).First();
                double dt = next.Wait;
                ElapsedAv += dt;
                foreach (var unit in live) unit.Gauge = Math.Max(0, unit.Gauge - dt * Math.Max(1, unit.Speed));
                if (next.Gauge < Epsilon) next.Gauge = 0;
                if (!next.Enemy)
                {
                    next.Guard = null; Actor = next; BonusUsed = false; return;
                }
                if (next.PoisonTurns > 0)
                {
                    next.PoisonTurns--;
                    next.Hp = Math.Max(0, next.Hp - 9);
                    Add(next.Name + " takes 9 poison damage.");
                    if (CheckEnd()) return;
                    if (!next.Alive) continue;
                }
                var target = Allies.First(x => x.Alive);
                int damage = Math.Max(1, next.Attack - target.Armor - (next.Broken(PartKind.Arm) ? 10 : 0));
                if (target.Guard == next.Telegraph) { damage = Math.Max(1, damage / (_shelter ? 4 : 3)); target.Guard = null; }
                target.Hp = Math.Max(0, target.Hp - damage);
                Add(next.Name + " > " + target.Name + " " + next.Telegraph + ": " + damage);
                next.Telegraph = next.Telegraph == PartKind.Head ? PartKind.Torso : PartKind.Head;
                next.Gauge = FullGauge;
            }
            if (!CheckEnd()) throw new InvalidOperationException("Turn scheduler failed to reach a player.");
        }

        private bool CheckEnd()
        {
            if (!Allies.Any(x => x.Alive) || !Enemies.Any(x => x.Alive))
            {
                Victory = Allies.Any(x => x.Alive);
                Done = true; Actor = null;
            }
            return Done;
        }

        private void Add(string text)
        {
            Log.Add(text);
            if (Log.Count > 8) Log.RemoveAt(0);
        }
    }
}
