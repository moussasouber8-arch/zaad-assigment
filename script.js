// ---------- Account data (Local Storage) ----------
const KEY = "zaad_demo_v1";
const fresh = () => ({
  balance: 50000,
  pin: "1234",
  id: "8591554",
  phone: "252634000000",
  history: [],
});
let acc = load();
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s.balance === "number") return s;
  } catch (e) {}
  return fresh();
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(acc));
  } catch (e) {}
  showBal();
}
const fmt = (n) =>
  "SLSH" +
  n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const $ = (id) => document.getElementById(id);
function showBal() {
  $("bal").textContent = fmt(acc.balance);
}

// ---------- Dialer ----------
let dial = "";
const keys = [
  ["1", ""],
  ["2", "ABC"],
  ["3", "DEF"],
  ["4", "GHI"],
  ["5", "JKL"],
  ["6", "MNO"],
  ["7", "PQRS"],
  ["8", "TUV"],
  ["9", "WXYZ"],
  ["*", ""],
  ["0", "+"],
  ["#", ""],
];
$("pad").innerHTML = keys
  .map(
    (k) =>
      `<button data-k="${k[0]}">${k[0]}<small>${k[1] || "&nbsp;"}</small></button>`,
  )
  .join("");
$("pad").onclick = (e) => {
  const b = e.target.closest("button");
  if (b && !$("ov").classList.contains("on")) {
    dial += b.dataset.k;
    drawNum();
  }
};
$("del").onclick = () => {
  dial = dial.slice(0, -1);
  drawNum();
};
function drawNum() {
  $("num").textContent = dial;
}
$("call").onclick = () => {
  if ($("ov").classList.contains("on")) return;
  if (dial === "*222#") {
    trace('dial === "*222#"  → true, start session');
    startSession();
    dial = "";
    drawNum();
  } else {
    trace('dial === "*222#"  → false');
    open("Connection problem or invalid MMI code.", { msg: true });
    dial = "";
    drawNum();
  }
};
setInterval(() => {
  $("clock").textContent = new Date().toTimeString().slice(0, 5);
}, 1000);
$("clock").textContent = new Date().toTimeString().slice(0, 5);

// ---------- Dialog ----------
let mode = "input";
function open(text, o = {}) {
  $("txt").textContent = text;
  mode = o.msg ? "msg" : "input";
  $("inp").style.display = o.msg ? "none" : "block";
  $("inp").type = o.secret ? "password" : "text";
  $("inp").value = "";
  $("b1").style.display = o.msg ? "none" : "block";
  $("b2").textContent = o.msg ? "OK" : "Send";
  $("ov").classList.add("on");
  if (!o.msg) setTimeout(() => $("inp").focus(), 50);
}
function close() {
  $("ov").classList.remove("on");
  s = null;
}
$("b1").onclick = () => {
  trace("Cancel pressed → session closed");
  close();
};
$("b2").onclick = () => {
  if (mode === "msg") close();
  else handle($("inp").value.trim());
};
$("inp").onkeydown = (e) => {
  if (e.key === "Enter") $("b2").click();
};

// ---------- Session logic: all conditionals ----------
const MENU =
  "-- ZAAD SERVICES --\n1. Eeg Hadhaagaaga\n2. Lacag Dirid\n3. Lacag Labixid\n4. Ku Iibso\n5. Itus Dhaqdhaqaaq\n6. E-Voucher(Recharge)\n7. Maareynta\n8. Darasalam Bank\n9. TAAJ\n00. ka Bax";
const PINQ = "<-ZAAD SERVICES->\nFadlan Geli PIN-kaaga(Enter Your PIN)";
let s = null;

function startSession() {
  s = { step: "menu", next: "", d: {}, tries: 0 };
  ask("menu", MENU);
}
function ask(step, text, secret) {
  s.step = step;
  trace('   → step = "' + step + '"');
  open(text, { secret: !!secret });
}
function end(text) {
  trace("   → end session");
  open(text, { msg: true });
  s = null;
}
function askPin(next) {
  s.next = next;
  ask("pin", PINQ, true);
}
function push(type, amt, who) {
  acc.history.unshift({
    type,
    amt,
    who,
    day: new Date().toISOString().slice(0, 10),
  });
  acc.history = acc.history.slice(0, 20);
}

function handle(v) {
  if (!s) return close();
  trace(
    'if (step === "' +
      s.step +
      '")  input = "' +
      (s.step.startsWith("pin") ? "••••" : v) +
      '"',
  );

  if (s.step === "menu") {
    if (v === "1") askPin("balance");
    else if (v === "2")
      ask("send_num", "Geli lambarka aad u dirayso\n(Enter phone number):");
    else if (v === "3")
      ask("wd_amt", "Geli lacagta aad rabto inaad labixiso\n(Enter amount):");
    else if (v === "4")
      ask("buy_code", "Geli koodhka ganacsatada\n(Enter merchant code):");
    else if (v === "5") askPin("statement");
    else if (v === "6")
      ask("vc_amt", "E-VOUCHER\n1. SLSH 1,000\n2. SLSH 5,000\n3. SLSH 10,000");
    else if (v === "7") ask("mng", "MAAREYNTA\n1. Bedel PIN-ka (Change PIN)");
    else if (v === "8" || v === "9")
      end(
        "Adeegan dhawaan ayuu diyaar noqonayaa.\n(This service is not in the demo.)",
      );
    else if (v === "00") {
      trace("   → 00 = exit");
      close();
    } else ask("menu", "Doorasho khaldan (Invalid choice)\n\n" + MENU);
  } else if (s.step === "pin") {
    if (v === acc.pin) {
      s.tries = 0;
      trace("   → PIN correct, run: " + s.next);
      run(s.next);
    } else if (++s.tries >= 3)
      end("PIN-ka waa khaldan yahay 3 jeer.\nSession-ka waa la xiray.");
    else
      ask(
        "pin",
        "PIN khaldan. Isku day mar kale (" + s.tries + "/3)\n" + PINQ,
        true,
      );
  } else if (s.step === "send_num") {
    if (/^\d{9,12}$/.test(v)) {
      s.d.to = v;
      ask("send_amt", "Geli lacagta (Enter amount in SLSH):");
    } else ask("send_num", "Lambar khaldan. Geli 9 ilaa 12 lambar:");
  } else if (s.step === "send_amt") {
    const amt = Number(v);
    if (!(amt > 0)) ask("send_amt", "Lacag khaldan. Geli tiro:");
    else if (amt > acc.balance)
      end("Hadhaagaagu kuma filna.\nHadhaagaaga: " + fmt(acc.balance));
    else {
      s.d.amt = amt;
      askPin("send");
    }
  } else if (s.step === "wd_amt") {
    const amt = Number(v);
    if (!(amt > 0)) ask("wd_amt", "Lacag khaldan. Geli tiro:");
    else if (amt > acc.balance)
      end("Hadhaagaagu kuma filna.\nHadhaagaaga: " + fmt(acc.balance));
    else {
      s.d.amt = amt;
      ask("wd_agent", "Geli koodhka wakiilka (Agent code):");
    }
  } else if (s.step === "wd_agent") {
    if (/^\d{3,8}$/.test(v)) {
      s.d.agent = v;
      askPin("withdraw");
    } else ask("wd_agent", "Koodh khaldan. Geli 3 ilaa 8 lambar:");
  } else if (s.step === "buy_code") {
    if (/^\d{3,8}$/.test(v)) {
      s.d.shop = v;
      ask("buy_amt", "Geli lacagta (Enter amount):");
    } else ask("buy_code", "Koodh khaldan. Geli 3 ilaa 8 lambar:");
  } else if (s.step === "buy_amt") {
    const amt = Number(v);
    if (!(amt > 0)) ask("buy_amt", "Lacag khaldan. Geli tiro:");
    else if (amt > acc.balance)
      end("Hadhaagaagu kuma filna.\nHadhaagaaga: " + fmt(acc.balance));
    else {
      s.d.amt = amt;
      askPin("buy");
    }
  } else if (s.step === "vc_amt") {
    if (v === "1") s.d.amt = 1000;
    else if (v === "2") s.d.amt = 5000;
    else if (v === "3") s.d.amt = 10000;
    if (!s.d.amt)
      ask(
        "vc_amt",
        "Doorasho khaldan.\n1. SLSH 1,000\n2. SLSH 5,000\n3. SLSH 10,000",
      );
    else if (s.d.amt > acc.balance)
      end("Hadhaagaagu kuma filna.\nHadhaagaaga: " + fmt(acc.balance));
    else askPin("voucher");
  } else if (s.step === "mng") {
    if (v === "1") ask("pin_old", "Geli PIN-kaaga hadda (Current PIN):", true);
    else ask("mng", "Doorasho khaldan.\nMAAREYNTA\n1. Bedel PIN-ka");
  } else if (s.step === "pin_old") {
    if (v === acc.pin) ask("pin_new", "Geli PIN cusub (4 digits):", true);
    else end("PIN-ka hadda waa khaldan yahay.");
  } else if (s.step === "pin_new") {
    if (/^\d{4}$/.test(v)) {
      s.d.np = v;
      ask("pin_conf", "Ku celi PIN-ka cusub (Confirm):", true);
    } else
      ask("pin_new", "PIN waa inuu ahaadaa 4 lambar.\nGeli PIN cusub:", true);
  } else if (s.step === "pin_conf") {
    if (v === s.d.np) {
      acc.pin = v;
      save();
      end("PIN-kaaga waa la beddelay.\n(PIN changed successfully)");
    } else end("PIN-yadu isma waafaqsana.\n(PINs do not match)");
  }
}

function run(kind) {
  const d = s.d;
  if (kind === "balance") {
    end(
      "<-ZAAD SHILLING- >\nXisaabtaada(" +
        acc.id +
        "-" +
        acc.phone +
        ")\nHadhaageedu waa " +
        fmt(acc.balance),
    );
  } else if (kind === "send") {
    acc.balance -= d.amt;
    push("Dirid", -d.amt, d.to);
    save();
    end(
      "Waxaad u dirtay " +
        fmt(d.amt) +
        " lambarka " +
        d.to +
        ".\nHadhaagaaga: " +
        fmt(acc.balance),
    );
  } else if (kind === "withdraw") {
    acc.balance -= d.amt;
    push("Labixid", -d.amt, "Wakiil " + d.agent);
    save();
    end(
      "Waxaad labixisay " +
        fmt(d.amt) +
        " wakiilka " +
        d.agent +
        ".\nHadhaagaaga: " +
        fmt(acc.balance),
    );
  } else if (kind === "buy") {
    acc.balance -= d.amt;
    push("Iib", -d.amt, "Ganacsade " + d.shop);
    save();
    end(
      "Waxaad bixisay " +
        fmt(d.amt) +
        " ganacsade " +
        d.shop +
        ".\nHadhaagaaga: " +
        fmt(acc.balance),
    );
  } else if (kind === "voucher") {
    acc.balance -= d.amt;
    push("Recharge", -d.amt, "E-Voucher");
    save();
    end(
      "Recharge-ka " +
        fmt(d.amt) +
        " waa guuleystay.\nHadhaagaaga: " +
        fmt(acc.balance),
    );
  } else if (kind === "statement") {
    if (acc.history.length === 0)
      end("Wax dhaqdhaaq ah ma jiro.\n(No activity yet)");
    else
      end(
        "ITUS DHAQDHAAQ\n" +
          acc.history
            .slice(0, 5)
            .map(
              (h) =>
                h.day +
                " " +
                h.type +
                " " +
                h.amt.toLocaleString("en-US") +
                " " +
                h.who,
            )
            .join("\n"),
      );
  }
}

// ---------- Trace panel + side buttons ----------
function trace(t) {
  const el = $("trace");
  el.textContent += t + "\n";
  el.scrollTop = el.scrollHeight;
}
$("reset").onclick = () => {
  acc = fresh();
  save();
  $("trace").textContent = "";
  trace("account reset to defaults");
};
$("add").onclick = () => {
  acc.balance += 10000;
  save();
  trace("balance += 10000");
};
showBal();
trace("Ready. Dial *222# on the phone.");
