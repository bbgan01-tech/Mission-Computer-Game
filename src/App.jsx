import { useState, useEffect } from "react";
import { motion } from "framer-motion";

import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, getDocs, deleteDoc, doc } from "firebase/firestore";

import "./styles.css";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_API_KEY,
  authDomain: import.meta.env.VITE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// ✅ เพิ่มตัวเลือก 4 ข้อ
const questions = [
  {
    q: "อุปกรณ์ใดทำหน้าที่เป็นสมองของคอมพิวเตอร์",
    choices: ["CPU", "RAM", "Hard Disk", "Mouse"],
    a: "CPU",
    explain: "CPU คือหน่วยประมวลผล",
  },
  {
    q: "RAM มีหน้าที่อะไร",
    choices: ["เก็บข้อมูลถาวร", "เก็บข้อมูลชั่วคราว", "แสดงผล", "ประมวลผล"],
    a: "เก็บข้อมูลชั่วคราว",
    explain: "ใช้ระหว่างทำงาน",
  },
  {
    q: "อุปกรณ์ใดใช้เก็บข้อมูลถาวร",
    choices: ["RAM", "CPU", "Hard Disk", "Monitor"],
    a: "Hard Disk",
    explain: "เก็บข้อมูลระยะยาว",
  },
  {
    q: "เมาส์และคีย์บอร์ดจัดเป็นอะไร",
    choices: ["Input", "Output", "Storage", "Software"],
    a: "Input",
    explain: "อุปกรณ์รับข้อมูล",
  },
  {
    q: "จอภาพเป็นอุปกรณ์ประเภทใด",
    choices: ["Input", "Output", "CPU", "RAM"],
    a: "Output",
    explain: "อุปกรณ์แสดงผล",
  },
];
export default function Game() {
  const [name, setName] = useState("");
  const [joined, setJoined] = useState(false);
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [players, setPlayers] = useState([]);
  const [time, setTime] = useState(30);
  const [showExplain, setShowExplain] = useState(false);
  const [isCorrect, setIsCorrect] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminPass, setAdminPass] = useState("");

  useEffect(() => {
    const qRef = query(collection(db, "scores"), orderBy("score", "desc"));
    const unsub = onSnapshot(qRef, (snapshot) => {
      setPlayers(snapshot.docs.map(doc => doc.data()));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!joined) return;
    if (time === 0) handleSubmit();
    const timer = setTimeout(() => setTime(time - 1), 1000);
    return () => clearTimeout(timer);
  }, [time, joined]);

  const handleSubmit = async () => {
    const correct = selected === questions[step].a;
    setIsCorrect(correct);

    if (correct) setScore(prev => prev + 1);

    setShowExplain(true);

    setTimeout(async () => {
      setShowExplain(false);
      setSelected(null);
      setIsCorrect(null);
      setTime(30);

      if (step + 1 < questions.length) {
        setStep(step + 1);
      } else {
        await addDoc(collection(db, "scores"), {
          name,
          score: correct ? score + 1 : score,
        });

        setJoined(false);
        setStep(0);
        setScore(0);
      }
    }, 2000);
  };

  const clearScores = async () => {
    if (adminPass !== import.meta.env.VITE_ADMIN_PASSWORD) {
      alert("❌ รหัสไม่ถูกต้อง");
      return;
    }

    const snapshot = await getDocs(collection(db, "scores"));
    for (let d of snapshot.docs) {
      await deleteDoc(doc(db, "scores", d.id));
    }

    alert("🧹 ล้างคะแนนแล้ว!");
    setShowAdmin(false);
    setAdminPass("");
  };

  if (!joined) {
    return (
      <div className="center">
        <div className="card">
          <div className="adminBtnWrap">
            <button className="clearBtn" onClick={() => setShowAdmin(true)}>🧹</button>
          </div>

          <div className="headerRow">
            <span className="icon">🏆</span>
            <h1 className="title">Leaderboard</h1>
          </div>

          {players.map((p, i) => (
            <div key={i} className="rank">#{i + 1} {p.name} - {p.score}</div>
          ))}

          <input className="input" placeholder="ชื่อผู้เล่น" value={name} onChange={(e) => setName(e.target.value)} />

          <button className="playBtn" onClick={() => setJoined(true)}>🚀 เข้าเล่น</button>

          {showAdmin && (
            <>
              <div className="overlay" onClick={() => setShowAdmin(false)} />

              <div className="popup">
                <div className="closeBtnWrap">
                  <button className="closeBtn" onClick={() => setShowAdmin(false)}>✖</button>
                </div>

                <p>🔐</p>

                <input
                  type="password"
                  className="popupInput"
                  value={adminPass}
                  onChange={(e) => setAdminPass(e.target.value)}
                />

                <button className="playBtn" onClick={clearScores}>ยืนยันล้าง</button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg">
      <motion.div className="card" initial={{ scale: 0.8 }} animate={{ scale: 1 }}>
        <h2 className="header">⏱ {time}s | คะแนน: {score}</h2>

        <p className="question">{questions[step].q}</p>

        {!showExplain ? (
          <>
            <div className="grid">
              {questions[step].choices.map((choice, i) => {
                let bg = "#3b82f6";
                if (selected === choice) bg = "#9333ea";

                return (
                  <button
                    key={i}
                    className="choice"
                    onClick={() => setSelected(choice)}
                    style={{ background: bg }}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>

            <button className="submit" onClick={handleSubmit} disabled={!selected}>
              ✅ ยืนยันคำตอบ
            </button>
          </>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {isCorrect ? (
              <>
                <p className="correct">✅ ถูกต้อง!</p>
                <p>{questions[step].explain}</p>
              </>
            ) : (
              <p style={{ color: "red", fontSize: 20 }}>❌ ผิด!</p>
            )}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
