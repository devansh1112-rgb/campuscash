import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, addDoc, query, where, orderBy, onSnapshot, deleteDoc, doc, setDoc, getDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

/*
  STEP: Replace the placeholder values below with your Firebase Web App config.
  Firebase Console > Project settings > Your apps > SDK setup and configuration.
*/
const firebaseConfig = {
apiKey: "AIzaSyDSOlmRKmm3w_Qhck5Kjh54wLeM9nst7z8",
  authDomain: "campuscash-uct512.firebaseapp.com",
  projectId: "campuscash-uct512",
  storageBucket: "campuscash-uct512.firebasestorage.app",
  messagingSenderId: "403921290522",
  appId: "1:403921290522:web:d905a2cb40ef1b7fdb18a3"
  
};

const configured = !Object.values(firebaseConfig).some(v => v.startsWith("PASTE_"));
const $ = id => document.getElementById(id);
const authPanel = $("auth-panel"), appContent = $("app-content");
let auth, db, currentUser, unsubscribeExpenses, chart;
let expenses = [], budgetAmount = 0;

function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2600);
}
function money(n) { return "₹" + Number(n || 0).toLocaleString("en-IN", {maximumFractionDigits:2}); }
function currentMonthKey() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; }
function monthExpenses() { return expenses.filter(e => (e.date || "").slice(0,7) === currentMonthKey()); }
function showAuthError(err) { $("auth-message").textContent = err.message.replace("Firebase: ",""); }

if (configured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  $("auth-message").textContent = "";
} else {
  $("auth-message").textContent = "Setup required: add your Firebase web app configuration in public/app.js.";
  $("signin").disabled = true; $("signup").disabled = true;
}

$("signup").addEventListener("click", async () => {
  try { await createUserWithEmailAndPassword(auth, $("email").value.trim(), $("password").value); }
  catch (e) { showAuthError(e); }
});
$("signin").addEventListener("click", async () => {
  try { await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value); }
  catch (e) { showAuthError(e); }
});
$("logout-btn").addEventListener("click", () => signOut(auth));

if (configured) onAuthStateChanged(auth, async user => {
  currentUser = user;
  authPanel.hidden = !!user;
  appContent.hidden = !user;
  $("logout-btn").hidden = !user;
  if (!user) {
    if (unsubscribeExpenses) unsubscribeExpenses();
    expenses = []; render();
    $("user-label").textContent = "Student";
    $("user-email").textContent = "Not signed in";
    return;
  }
  $("user-label").textContent = user.email.split("@")[0];
  $("user-email").textContent = user.email;
  $("avatar").textContent = user.email[0].toUpperCase();
  $("welcome").textContent = "Welcome back, " + user.email.split("@")[0] + "!";
  $("month-label").textContent = new Date().toLocaleDateString("en-IN",{month:"long",year:"numeric"});
  await loadBudget();
  const q = query(collection(db,"expenses"), where("uid","==",user.uid), orderBy("date","desc"));
  unsubscribeExpenses = onSnapshot(q, snap => {
    expenses = snap.docs.map(d => ({id:d.id,...d.data()}));
    render();
  }, err => toast("Could not load expenses: " + err.message));
});

async function loadBudget() {
  const ref = doc(db,"budgets",currentUser.uid);
  const snap = await getDoc(ref);
  budgetAmount = snap.exists() ? Number(snap.data().amount || 0) : 0;
  $("budget-input").value = budgetAmount || "";
  render();
}
$("budget-form").addEventListener("submit", async e => {
  e.preventDefault();
  const amount = Number($("budget-input").value);
  if (!amount || amount <= 0) return toast("Enter a valid budget.");
  try {
    await setDoc(doc(db,"budgets",currentUser.uid),{uid:currentUser.uid,amount,updatedAt:serverTimestamp()});
    budgetAmount = amount; render(); toast("Monthly budget saved to cloud.");
  } catch (err) { toast(err.message); }
});

function render() {
  const month = monthExpenses();
  const total = month.reduce((s,e)=>s+Number(e.amount||0),0);
  $("total-spent").textContent = money(total);
  $("budget-value").textContent = money(budgetAmount);
  $("remaining").textContent = money(budgetAmount-total);
  $("remaining").style.color = budgetAmount && total>budgetAmount ? "#d45e66" : "";
  $("transaction-count").textContent = expenses.length;
  $("budget-status").textContent = budgetAmount ? (total>budgetAmount ? "You are over budget" : "You are within budget") : "Set a budget to begin";
  const percent = budgetAmount ? Math.min(100,total/budgetAmount*100) : 0;
  $("budget-progress").style.width = percent + "%";
  $("budget-caption").textContent = budgetAmount ? `${percent.toFixed(1)}% of your monthly budget used` : "No budget set yet.";
  const tbody = $("expense-list"); tbody.innerHTML = "";
  if (!expenses.length) tbody.innerHTML = '<tr><td colspan="5" class="empty">No expenses yet. Add your first transaction.</td></tr>';
  expenses.slice(0,30).forEach(e => {
    const tr = document.createElement("tr");
    const cells = [e.description,e.category,e.date,money(e.amount)];
    cells.forEach((v,i)=>{const td=document.createElement("td"); if(i===1){const span=document.createElement("span");span.className="category";span.textContent=v;td.append(span)}else{td.textContent=v;if(i===3)td.className="amount"}tr.append(td)});
    const action=document.createElement("td"), del=document.createElement("button");del.className="delete";del.textContent="Delete";del.addEventListener("click",()=>removeExpense(e.id));action.append(del);tr.append(action);tbody.append(tr);
  });
  drawChart(month);
}
function drawChart(items) {
  const totals = {};
  items.forEach(e => totals[e.category]=(totals[e.category]||0)+Number(e.amount||0));
  const labels = Object.keys(totals);
  if (chart) chart.destroy();
  chart = new Chart($("category-chart"), {
    type:"doughnut",
    data:{labels:labels.length?labels:["No expenses"],datasets:[{data:labels.length?Object.values(totals):[1],backgroundColor:["#7164e8","#23b58a","#f0a04b","#4b9ce6","#e56f9c","#8c77c9","#9ba1b5"],borderWidth:0,hoverOffset:5}]},
    options:{responsive:true,maintainAspectRatio:false,cutout:"70%",plugins:{legend:{position:"right",labels:{usePointStyle:true,boxWidth:8,padding:15,font:{size:10}}}}}
  });
}

const dialog = $("expense-dialog");
function openDialog() {
  if (!currentUser) return toast("Please sign in first.");
  $("expense-form").reset(); $("expense-date").value = new Date().toISOString().slice(0,10); $("expense-message").textContent=""; dialog.showModal();
}
["add-top","add-inline"].forEach(id => $(id).addEventListener("click",openDialog));
$("close-dialog").addEventListener("click",()=>dialog.close());
$("expense-form").addEventListener("submit", async e => {
  e.preventDefault();
  const description=$("description").value.trim(), amount=Number($("amount").value), date=$("expense-date").value;
  if(!description||amount<=0||!date)return $("expense-message").textContent="Please complete all fields with a valid amount.";
  $("save-expense").disabled=true;
  try {
    await addDoc(collection(db,"expenses"),{uid:currentUser.uid,description,amount,category:$("category").value,date,createdAt:serverTimestamp()});
    dialog.close(); toast("Expense saved to Cloud Firestore.");
  } catch(err) { $("expense-message").textContent=err.message; }
  finally {$("save-expense").disabled=false;}
});
async function removeExpense(id) {
  if(!confirm("Delete this expense?"))return;
  try { await deleteDoc(doc(db,"expenses",id)); toast("Expense deleted."); }
  catch(err) { toast(err.message); }
}
