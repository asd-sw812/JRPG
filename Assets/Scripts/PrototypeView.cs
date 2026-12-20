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
        private bool resetConfirm;
        private string saveMessage = "";
        private Transform map;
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
            var camera = new GameObject("Prototype camera").AddComponent<Camera>();
            camera.transform.position = new Vector3(5, 11, -8);
            camera.transform.LookAt(new Vector3(5, 0, 3));
            camera.orthographic = true; camera.orthographicSize = 6.9f;
            camera.clearFlags = CameraClearFlags.SolidColor;
            camera.backgroundColor = new Color(.08f, .10f, .15f);
            camera.rect = new Rect(.38f, 0, .62f, 1);
            var light = new GameObject("Prototype light").AddComponent<Light>();
            light.type = LightType.Directional; light.intensity = 1.5f;
            light.transform.rotation = Quaternion.Euler(50, -25, 0);
            RenderSettings.ambientLight = Color.white * .46f;
            map = new GameObject("Geometry placeholders").transform;
            Redraw();
        }

        private void Redraw()
        {
            foreach (Transform child in map) Destroy(child.gameObject);
            for (int z = 0; z < Campaign.Height; z++)
                for (int x = 0; x < Campaign.Width; x++)
                {
                    bool wall = Campaign.Wall(x, z);
                    Color shade = game.Inside ? new Color(.26f, .22f, .33f) : new Color(.45f, .48f, .51f);
                    Block(x, z, -.12f, new Vector3(.98f, .18f, .98f), shade);
                    if (wall) Block(x, z, .41f, new Vector3(.98f, 1, .98f), new Color(.35f, .35f, .42f));
                    if (!game.Inside) continue;
                    Place type = game.ObjectAt(x, z);
                    if (type == Place.Nothing) continue;
                    Color c;
                    switch (type)
                    {
                        case Place.Ice: c = Color.cyan; break;
                        case Place.Stairs: c = game.CoreBroken ? Color.green : Color.gray; break;
                        case Place.Core: c = Color.magenta; break;
                        case Place.Elite: c = new Color(1f, .48f, .10f); break;
                        default: c = new Color(.85f, .17f, .21f); break;
                    }
                    Block(x, z, .28f, new Vector3(.64f, .6f, .64f), c);
                }
            if (game.Inside) Block(2, 1, .16f, new Vector3(.44f, .34f, .44f), game.SwitchOn ? Color.green : new Color(.93f, .85f, .65f));
            Block(game.X, game.Y, .42f, new Vector3(.45f, .85f, .45f), Color.yellow);
        }

        private void Block(int x, int z, float y, Vector3 scale, Color color)
        {
            var block = GameObject.CreatePrimitive(PrimitiveType.Cube);
            block.transform.SetParent(map, false);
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
            if (evt.type != EventType.KeyDown || !game.Inside || battle != null) return;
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
        }

        private void Button(string title, Func<bool> execute)
        { if (GUILayout.Button(title, GUILayout.MinHeight(27))) Change(execute); }
        private void MapPanel()
        {
            GUILayout.Label("WASD / arrows: move. E: interact next to a marker.");
            GUILayout.Label("Cream = breaker     Cyan = ice     Orange = elite");
            GUILayout.Label("Red = enemy / boss     Magenta = core     Green = exit");
            GUILayout.Label("North is toward the top of the view.");
            GUILayout.BeginHorizontal();
            Button("Left", () => game.Move(-1, 0)); Button("Up", () => game.Move(0, 1));
            Button("Down", () => game.Move(0, -1)); Button("Right", () => game.Move(1, 0));
            GUILayout.EndHorizontal();
            Button("Interact", game.Interact);
            if (GUILayout.Button("Return early")) Change(() => { game.Leave(); return true; });
        }

        private void LifePanel()
        {
            if (game.Period == Period.Morning) Button(game.Weekend ? "Start weekend (free)" : "Attend class (free)", game.Attend);
            if (game.Period == Period.School || game.Period == Period.Night)
            {
                GUILayout.BeginHorizontal();
                Button("Study [1]", () => game.Spend(SchoolAction.Study));
                Button("Train [2]", () => game.Spend(SchoolAction.Train));
                if (game.Weekend) Button("Work [2]", () => game.Spend(SchoolAction.Work));
                GUILayout.EndHorizontal();
                for (int i = 0; i < 3; i++)
                {
                    int index = i;
                    GUILayout.BeginHorizontal();
                    Button("Bond " + Campaign.Names[i] + " [" + game.Bonds[i] + "]", () => game.Spend(SchoolAction.Social, index));
                    if (game.Bonds[i] >= 2)
                    {
                        Button(game.Party[i] ? "Bench" : "Bring", () => game.ToggleParty(index));
                        if (!game.Party[i]) Button(game.Jobs[i] ? "On quest" : "Quest", () => game.Dispatch(index));
                    }
                    GUILayout.EndHorizontal();
                }
            }
            if (game.Period == Period.School) Button("16:00 / Enter erosion", game.StartErosion);
            if (game.Period == Period.Night) Button("Sleep / Next day", game.NextDay);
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

        private void Load()
        {
            try
            {
                if (!PlayerPrefs.HasKey(SaveKey)) { saveMessage = "No save found."; return; }
                var saved = JsonUtility.FromJson<Campaign>(PlayerPrefs.GetString(SaveKey));
                if (saved == null || saved.Day < 1 || saved.Day > Campaign.Days || saved.Inside || saved.Pending != Encounter.None
                    || saved.Bonds == null || saved.Bonds.Length != 3 || saved.Links == null || saved.Links.Length != 3
                    || saved.ReserveXp == null || saved.ReserveXp.Length != 3 || saved.Contracts == null || saved.Contracts.Length != 3
                    || saved.Jobs == null || saved.Jobs.Length != 3 || saved.Party == null || saved.Party.Length != 3)
                { saveMessage = "Unrecognized save."; return; }
                game = saved; saveMessage = "Loaded."; Redraw();
            }
            catch (Exception e) { saveMessage = "Load failed: " + e.Message; }
        }
    }
}
