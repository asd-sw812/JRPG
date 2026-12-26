using System;
using System.Linq;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace SchoolRpg
{
    /// <summary>Temporary Unity presentation. The Campaign and Battle rules don't depend on Unity.</summary>
    public sealed class PrototypeView : MonoBehaviour
    {
        private Campaign game = new Campaign();
        private Battle battle;
        private int enemyIndex, partIndex;
        private bool resetConfirm, showSchedule = true;
        private string saveMessage = "";
        private Transform map, ground, markers;
        private Camera viewCamera;
        private bool? groundInside;
        private Vector2 scroll;
        private const string SaveKey = "school-jrpg-prototype-v1";

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void Boot()
        {
            if (SceneManager.GetActiveScene().name != "Prototype") return;
            if (FindAnyObjectByType<PrototypeView>() == null)
                new GameObject("School JRPG Prototype").AddComponent<PrototypeView>();
        }

        private void Awake()
        {
            var camera = viewCamera = new GameObject("Prototype camera").AddComponent<Camera>();
            camera.transform.position = new Vector3(10, 20, -11);
            camera.transform.LookAt(new Vector3(10, 0, 6));
            camera.orthographic = true;
            camera.clearFlags = CameraClearFlags.SolidColor;
            camera.backgroundColor = new Color(.08f, .10f, .15f);
            camera.rect = new Rect(.38f, 0, .62f, 1);
            var light = new GameObject("Prototype light").AddComponent<Light>();
            light.type = LightType.Directional; light.intensity = 1.5f;
            light.transform.rotation = Quaternion.Euler(50, -25, 0);
            RenderSettings.ambientLight = Color.white * .46f;
            map = new GameObject("Geometry placeholders").transform;
            ground = new GameObject("Ground and walls").transform;
            ground.SetParent(map, false);
            markers = new GameObject("Interactive markers").transform;
            markers.SetParent(map, false);
            Redraw();
        }

        private void LateUpdate()
        {
            viewCamera.orthographicSize = Mathf.Max(7.6f, 11.2f / Mathf.Max(.15f, viewCamera.aspect));
        }

        private void Redraw()
        {
            bool rebuild = groundInside != game.Inside;
            if (rebuild)
            {
                Clear(ground);
                groundInside = game.Inside;
            }
            Clear(markers);
            for (int z = 0; z < Campaign.Height; z++)
                for (int x = 0; x < Campaign.Width; x++)
                {
                    if (rebuild)
                    {
                        Color shade = !game.Inside ? (x < 7 ? new Color(.43f, .50f, .55f) : x < 13 ? new Color(.39f, .52f, .48f) : new Color(.50f, .47f, .42f))
                            : x < 7 ? new Color(.26f, .22f, .33f)
                            : x < 13 ? new Color(.20f, .31f, .33f) : new Color(.33f, .21f, .26f);
                        Block(ground, x, z, -.12f, new Vector3(.98f, .18f, .98f), shade);
                        if (Campaign.Wall(x, z)) Block(ground, x, z, .41f, new Vector3(.98f, 1, .98f), new Color(.35f, .35f, .42f));
                    }
                    if (!game.Inside) continue;
                    Place type = game.ObjectAt(x, z);
                    Color c;
                    switch (type)
                    {
                        case Place.Nothing: continue;
                        case Place.Ice: c = Color.cyan; break;
                        case Place.Stairs: c = game.CoreBroken ? Color.green : Color.gray; break;
                        case Place.Core: c = Color.magenta; break;
                        case Place.Elite: c = game.SwitchOn ? new Color(1f, .48f, .10f) : Color.gray; break;
                        case Place.Breaker: c = game.SwitchOn ? Color.green : new Color(.93f, .85f, .65f); break;
                        case Place.Relay: c = game.RelayOn ? Color.green : new Color(.93f, .85f, .65f); break;
                        case Place.Gate: if (game.RelayOn) continue; c = Color.gray; break;
                        case Place.Cache: c = new Color(.25f, .72f, .40f); break;
                        default: c = new Color(.85f, .17f, .21f); break;
                    }
                    Block(markers, x, z, .28f, new Vector3(.64f, .6f, .64f), c);
                }
            if (game.AtSchool)
                for (int i = 0; i < Campaign.CompanionCount; i++)
                {
                    bool here = game.AvailableToday(i);
                    Block(markers, Campaign.RoomX(i), Campaign.RoomY(i), .10f,
                        new Vector3(.75f, .17f, .75f), new Color(.30f, .42f, .48f));
                    if (here) Block(markers, Campaign.RoomX(i), Campaign.RoomY(i), .5f,
                        new Vector3(.43f, .85f, .43f), game.LastSocialDay[i] == game.Day ? Color.gray : Color.green);
                }
            Block(markers, game.X, game.Y, .42f, new Vector3(.45f, .85f, .45f), Color.yellow);
        }

        private void Clear(Transform container)
        {
            foreach (Transform child in container)
            {
                child.gameObject.SetActive(false);
                Destroy(child.gameObject);
            }
        }

        private void Block(Transform layer, int x, int z, float y, Vector3 scale, Color color)
        {
            var block = GameObject.CreatePrimitive(PrimitiveType.Cube);
            block.transform.SetParent(layer, false);
            block.transform.position = new Vector3(x, y, z);
            block.transform.localScale = scale;
            var properties = new MaterialPropertyBlock();
            properties.SetColor("_Color", color);
            properties.SetColor("_BaseColor", color);
            block.GetComponent<Renderer>().SetPropertyBlock(properties);
            Destroy(block.GetComponent<Collider>());
        }

        private void Change(Func<bool> action)
        {
            action();
            if (game.Pending != Encounter.None && battle == null)
            {
                battle = new Battle(game, game.Pending);
                enemyIndex = partIndex = 0;
            }
            Redraw();
        }

        private void Key()
        {
            var evt = Event.current;
            if (evt.type != EventType.KeyDown || !game.CanWalk || battle != null) return;
            bool used = true;
            switch (evt.keyCode)
            {
                case KeyCode.LeftArrow: case KeyCode.A: Change(() => game.Move(-1, 0)); break;
                case KeyCode.RightArrow: case KeyCode.D: Change(() => game.Move(1, 0)); break;
                case KeyCode.UpArrow: case KeyCode.W: Change(() => game.Move(0, 1)); break;
                case KeyCode.DownArrow: case KeyCode.S: Change(() => game.Move(0, -1)); break;
                case KeyCode.E: Change(game.Interact); break;
                default: used = false; break;
            }
            if (used) evt.Use();
        }

        private void OnGUI()
        {
            Key();
            float scale = Mathf.Min(Screen.width / 1100f, Screen.height / 720f);
            if (scale <= 0) return;
            GUI.matrix = Matrix4x4.Scale(new Vector3(scale, scale, 1f));
            float logicalHeight = Screen.height / scale;
            GUILayout.BeginArea(new Rect(12, 12, 400, logicalHeight - 24), GUI.skin.box);
            scroll = GUILayout.BeginScrollView(scroll);
            GUILayout.Label("<b>SCHOOL JRPG / UNITY PROTOTYPE</b>", new GUIStyle(GUI.skin.label) { richText = true, fontSize = 17 });
            GUILayout.Label(game.Date.ToString("MM/dd ddd") + "  " + (game.Minute / 60).ToString("00") + ":" +
                (game.Minute % 60).ToString("00") + "  |  " + game.Period + "  |  AP " + game.AP + "/" + Campaign.MaxAp);
            GUILayout.Label("Lv " + game.Level + "   XP " + game.Xp + "   Credits " + game.Money + "   Essence " + game.Essence);
            GUILayout.Label(game.Message, new GUIStyle(GUI.skin.label) { wordWrap = true });
            if (battle != null) BattlePanel();
            else if (game.Inside) MapPanel();
            else LifePanel();
            GUILayout.EndScrollView();
            GUILayout.EndArea();
            if (game.AtSchool && battle == null) SchoolLabels(scale);
        }

        private void SchoolLabels(float scale)
        {
            // Actual world positions, with one legible label per fixed room; not a second map.
            var style = new GUIStyle(GUI.skin.box) { fontSize = 11, alignment = TextAnchor.MiddleCenter, wordWrap = true };
            for (int i = 0; i < Campaign.CompanionCount; i++)
            {
                Vector3 p = viewCamera.WorldToScreenPoint(new Vector3(Campaign.RoomX(i), .9f, Campaign.RoomY(i)));
                if (p.z <= 0) continue;
                bool present = game.AvailableToday(i);
                string label = Campaign.Hangouts[i] + "\n" + (present ? Campaign.Names[i] : "Away");
                GUI.color = present ? Color.white : new Color(.72f, .75f, .78f);
                GUI.Box(new Rect(p.x / scale - 53, (Screen.height - p.y) / scale - 36, 106, 34), label, style);
            }
            GUI.color = Color.white;
        }

        private void Button(string title, Func<bool> execute)
        { if (GUILayout.Button(title, GUILayout.MinHeight(27))) Change(execute); }
        private void MapPanel()
        {
            GUILayout.Label("WASD / arrows: move. E: interact next to a marker.");
            GUILayout.Label("Floor 1 / " + game.Zone + "   |   " + (Campaign.ErosionEnd - game.Minute) + " min left");
            GUILayout.Label(!game.SwitchOn && !game.IceOpen ? "Goal: restore west power or melt the emergency conduit ice."
                : !game.RelayOn ? "Goal: activate the science-wing relay. Archive elite requires the west breaker."
                : !game.BossDefeated ? "Goal: find the boss in the deep east wing."
                : !game.CoreBroken ? "Goal: destroy the core where the boss fell." : "Goal: use the east stairs.");
            GUILayout.Label("Cream = breaker or relay   Cyan = ice   Orange = elite");
            GUILayout.Label("Red = enemy / boss     Magenta = core     Green = exit");
            GUILayout.Label("North is toward the top of the view.");
            GUILayout.BeginHorizontal();
            Button("Left", () => game.Move(-1, 0)); Button("Up", () => game.Move(0, 1));
            Button("Down", () => game.Move(0, -1)); Button("Right", () => game.Move(1, 0));
            GUILayout.EndHorizontal();
            Button("Interact", game.Interact);
            if (GUILayout.Button("Return early")) Change(() => { game.Leave(); return true; });
        }

        private void SchoolPanel()
        {
            GUILayout.Label("Explore freely. Green = available student; gray = away / already met.");
            GUILayout.Label("WASD / arrows to move. E to greet at a fixed hangout.");
            GUILayout.BeginHorizontal();
            Button("Left", () => game.Move(-1, 0)); Button("Up", () => game.Move(0, 1));
            Button("Down", () => game.Move(0, -1)); Button("Right", () => game.Move(1, 0));
            GUILayout.EndHorizontal();
            GUI.enabled = game.NearbyCompanion >= 0;
            Button("Greet (free)", game.Interact);
            GUI.enabled = true;
            int i = game.TalkingTo;
            if (i >= 0 && game.NearCompanion(i))
            {
                GUILayout.Label(Campaign.Names[i] + " / " + Campaign.Hangouts[i] + " | Bond " + game.Bonds[i]);
                GUI.enabled = game.CanSocialize(i);
                Button("Spend time together [1 AP]", () => game.Spend(SchoolAction.Social, i));
                GUI.enabled = true;
                Button("Say goodbye", game.EndConversation);
            }
            GUILayout.Space(8);
        }

        private void LifePanel()
        {
            if (game.Period == Period.Morning) Button(game.Weekend ? "Start weekend (free)" : "Attend class (free)", game.Attend);
            if (game.Period == Period.School)
            {
                Button("16:00 / Gather at entrance and enter erosion", game.StartErosion);
                SchoolPanel();
            }
            if (game.Period == Period.Night) Button("Sleep / Next day", game.NextDay);
            if (game.Period == Period.School || game.Period == Period.Night)
            {
                GUILayout.BeginHorizontal();
                Button("Study [1]", () => game.Spend(SchoolAction.Study));
                Button("Train [2]", () => game.Spend(SchoolAction.Train));
                if (game.Weekend) Button("Work [2]", () => game.Spend(SchoolAction.Work));
                GUILayout.EndHorizontal();
                GUILayout.Label("Party " + (1 + game.ActiveCount) + "/4 | " + (game.AtSchool ? "Today: " : "School closed. Day schedule: ") +
                    string.Join(", ", Campaign.Names.Where((_, index) => game.AvailableToday(index))));
                showSchedule = GUILayout.Toggle(showSchedule, "School schedule and party management");
                for (int i = 0; i < Campaign.CompanionCount; i++)
                {
                    int index = i;
                    if (!showSchedule && game.Bonds[i] < Campaign.RecruitBond) continue;
                    GUILayout.Label(Campaign.Names[i] + " / " + Campaign.Hangouts[i] + " | "
                        + game.Availability(i) + " | Bond " + game.Bonds[i]);
                    if (game.Bonds[i] >= Campaign.RecruitBond)
                    {
                        GUILayout.BeginHorizontal();
                        GUI.enabled = !game.Jobs[i] && (game.Party[i] || game.ActiveCount < Campaign.MaxActive);
                        Button(game.Party[i] ? "Bench" : "Bring", () => game.ToggleParty(index));
                        GUI.enabled = !game.Jobs[i];
                        if (!game.Party[i]) Button(game.Jobs[i] ? "On quest" : "Quest", () => game.Dispatch(index));
                        GUI.enabled = true;
                        GUILayout.EndHorizontal();
                    }
                }
            }
            GUILayout.Space(10);
            GUILayout.Label("Growth: " + game.StatPoints + " stat points");
            if (game.StatPoints > 0) Button("Invest in strength", game.Upgrade);
            for (int i = 0; i < 3; i++)
            {
                int index = i;
                if (!game.Contracts[i]) Button("Contract: " + Campaign.Deities[i], () => game.MakeContract(index));
                else Button(Campaign.Deities[i] + ": " + game.Links[i] + (game.Links[i] < 5 ? "/5 (next skill) +1" : " (unlocked) +1"), () => game.Invest(index));
            }
            GUILayout.Space(10);
            GUILayout.BeginHorizontal();
            if (GUILayout.Button("Save")) Save();
            if (GUILayout.Button("Load")) Load();
            if (GUILayout.Button(resetConfirm ? "Confirm new game" : "New game"))
            {
                if (resetConfirm)
                {
                    game = new Campaign(); saveMessage = ""; Redraw();
                }
                resetConfirm = !resetConfirm;
            }
            GUILayout.EndHorizontal();
            GUILayout.Label(saveMessage);
        }

        private void BattlePanel()
        {
            if (battle.Done)
            {
                foreach (var line in battle.Log) GUILayout.Label(line);
                if (GUILayout.Button(battle.Victory ? "Collect victory rewards" : "Return after defeat"))
                {
                    game.Resolve(battle.Victory); battle = null; Redraw();
                }
                return;
            }
            GUILayout.Label("Acting: " + battle.Actor.Name + "  |  AV " + battle.ElapsedAv.ToString("0.0") + (battle.BonusUsed ? "  |  Bonus" : ""));
            foreach (var a in battle.Allies) GUILayout.Label(a.Name + "   HP " + a.Hp + "/" + a.MaxHp + "   SPD " + a.Speed);
            var enemies = battle.Enemies.Where(x => x.Alive).ToArray();
            enemyIndex = Mathf.Clamp(enemyIndex, 0, enemies.Length - 1);
            int selected = GUILayout.SelectionGrid(enemyIndex, enemies.Select(e => e.Name + " " + e.Hp).ToArray(), enemies.Length);
            if (selected != enemyIndex) { enemyIndex = selected; partIndex = 0; }
            var target = enemies[enemyIndex];
            var parts = target.Parts.Where(p => !p.Broken).ToArray();
            partIndex = Mathf.Clamp(partIndex, 0, parts.Length - 1);
            partIndex = GUILayout.SelectionGrid(partIndex, parts.Select(p => p.Kind + " / " + p.Weak).ToArray(), 2);
            GUILayout.Label("Next aim: " + target.Telegraph + "  |  " + parts[partIndex].Kind + " HP: " +
                (parts[partIndex].Kind == PartKind.Torso ? target.Hp : parts[partIndex].Hp));
            GUILayout.BeginHorizontal();
            if (GUILayout.Button("Strike")) battle.Use(Skill.Strike, target, parts[partIndex].Kind);
            else if (GUILayout.Button("Element (" + (battle.Actor == battle.Allies[0] && battle.FlameReady ? Element.Fire : battle.Actor.Element) + ")"))
                battle.Use(Skill.Elemental, target, parts[partIndex].Kind);
            GUILayout.EndHorizontal();
            GUILayout.BeginHorizontal();
            if (GUILayout.Button("Guard head")) battle.Use(Skill.GuardHead);
            if (GUILayout.Button("Guard torso")) battle.Use(Skill.GuardTorso);
            GUILayout.EndHorizontal();
            GUILayout.BeginHorizontal();
            if (GUILayout.Button("Heal [" + battle.RecoveryRemaining + "]")) battle.Use(Skill.Recover);
            if (battle.TeamReady && GUILayout.Button("Team skill")) battle.Use(Skill.Team, target, parts[partIndex].Kind);
            if (battle.PoisonReady && GUILayout.Button("Poison")) battle.Use(Skill.Poison, target, parts[partIndex].Kind);
            GUILayout.EndHorizontal();
            foreach (var line in battle.Log) GUILayout.Label(line);
        }

        private void Save()
        {
            try { PlayerPrefs.SetString(SaveKey, JsonUtility.ToJson(game)); PlayerPrefs.Save(); saveMessage = "Saved locally."; }
            catch (Exception e) { saveMessage = "Save failed: " + e.Message; }
        }

        private static bool RosterLength(int length) { return length == 3 || length == Campaign.CompanionCount; }

        private void Load()
        {
            try
            {
                if (!PlayerPrefs.HasKey(SaveKey)) { saveMessage = "No save found."; return; }
                var saved = JsonUtility.FromJson<Campaign>(PlayerPrefs.GetString(SaveKey));
                if (saved == null || saved.Day < 1 || saved.Day > Campaign.Days || saved.Inside || saved.Pending != Encounter.None
                    || saved.Bonds == null || !RosterLength(saved.Bonds.Length) || saved.Links == null || saved.Links.Length != 3
                    || saved.ReserveXp == null || !RosterLength(saved.ReserveXp.Length) || saved.Contracts == null || saved.Contracts.Length != 3
                    || saved.Jobs == null || !RosterLength(saved.Jobs.Length) || saved.Party == null || !RosterLength(saved.Party.Length))
                { saveMessage = "Unrecognized save."; return; }
                saved.UpgradeSave(); game = saved; saveMessage = "Loaded."; Redraw();
            }
            catch (Exception e) { saveMessage = "Load failed: " + e.Message; }
        }
    }
}
