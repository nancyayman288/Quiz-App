/**
 * ============================================
 * QUESTION CLASS
 * ============================================
 * 
 * This class handles displaying and interacting with a single question.
 * 
 * PROPERTIES TO CREATE:
 * - quiz (Quiz) - Reference to the Quiz instance
 * - container (HTMLElement) - DOM element to render into
 * - onQuizEnd (Function) - Callback when quiz ends
 * - questionData (object) - Current question from quiz.getCurrentQuestion()
 * - index (number) - Current question index
 * - question (string) - The decoded question text
 * - correctAnswer (string) - The decoded correct answer
 * - category (string) - The decoded category name
 * - wrongAnswers (array) - Decoded incorrect answers
 * - allAnswers (array) - Shuffled array of all answers
 * - answered (boolean) - Has user answered? Starts false
 * - timerInterval (number) - The setInterval ID
 * - timeRemaining (number) - Seconds left, starts at 30 seconds
 * 
 * METHODS TO IMPLEMENT:
 * - constructor(quiz, container, onQuizEnd)
 * - decodeHtml(html) - Decode HTML entities like &amp;
 * - shuffleAnswers() - Shuffle answers randomly
 * - getProgress() - Calculate progress percentage
 * - displayQuestion() - Render the question HTML
 * - addEventListeners() - Add click handlers to answers
 * - removeEventListeners() - Cleanup handlers
 * - startTimer() - Start countdown
 * - stopTimer() - Stop countdown
 * - handleTimeUp() - When timer reaches 0
 * - checkAnswer(choiceElement) - Check if answer is correct
 * - highlightCorrectAnswer() - Show correct answer
 * - getNextQuestion() - Load next or show results
 * - animateQuestion(duration) - Transition to next
 * 
 * HTML ENTITIES:
 * The API returns text with HTML entities like:
 * - &amp; should become &
 * - &quot; should become "
 * - &#039; should become '
 * 
 * Use this trick to decode:
 * const doc = new DOMParser().parseFromString(html, 'text/html');
 * return doc.documentElement.textContent;
 * 
 * SHUFFLE ALGORITHM (Fisher-Yates):
 * for (let i = array.length - 1; i > 0; i--) {
 *   const j = Math.floor(Math.random() * (i + 1));
 *   [array[i], array[j]] = [array[j], array[i]];
 * }
 */




import Quiz from "./quiz.js";

export default class Question {
  
  constructor(quiz, container, onQuizEnd) {
    this.correctSound = new Audio("audio/correct-.mpeg");
this.wrongSound = new Audio("audio/wrong.mpeg");

    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;
    this.questionData = this.quiz.getCurrentQuestion();
    this.index = this.quiz.currentQuestionIndex;

    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.wrongAnswers = this.questionData.incorrect_answers.map(ans => this.decodeHtml(ans));
    this.allAnswers = this.shuffleAnswers();
    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = 15;
  }

  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.documentElement.textContent;
  }

  shuffleAnswers() {
    const arr = [...this.wrongAnswers, this.correctAnswer];
    for(let i=arr.length-1;i>0;i--){
      const j = Math.floor(Math.random()*(i+1));
      [arr[i],arr[j]] = [arr[j],arr[i]];
    }
    return arr;
  }

  getProgress() {
    return Math.round(((this.index+1)/this.quiz.numberOfQuestions)*100);
  }

  displayQuestion() {
    const html = `
      <div class="game-card question-card">
        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${this.index+1}/${this.quiz.numberOfQuestions}</span>
          </div>
          <div class="xp-bar"><div class="xp-bar-fill" style="width:${this.getProgress()}%"></div></div>
        </div>
        <div class="stats-row">
          <div class="stat-badge category"><i class="fa-solid fa-bookmark"></i> <span>${this.questionData.category}</span></div>
          <div class="stat-badge difficulty ${this.quiz.difficulty}"><i class="fa-solid fa-face-smile"></i> <span>${this.quiz.difficulty}</span></div>
          <div class="stat-badge timer"><i class="fa-solid fa-stopwatch"></i> <span class="timer-value">${this.timeRemaining}</span>s</div>
          <div class="stat-badge counter"><i class="fa-solid fa-gamepad"></i> <span>${this.index+1}/${this.quiz.numberOfQuestions}</span></div>
        </div>
        <h2 class="question-text">${this.question}</h2>
        <div class="answers-grid">
          ${this.allAnswers.map((ans,i)=>`
            <button class="answer-btn" data-answer="${ans}">
              <span class="answer-key">${i+1}</span>
              <span class="answer-text">${ans}</span>
            </button>`).join("")}
        </div>
        <p class="keyboard-hint"><i class="fa-regular fa-keyboard"></i> Press 1-4 to select</p>
        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value">${this.quiz.score}</div>
          </div>
        </div>
      </div>
    `;
    this.container.innerHTML = html;
    this.addEventListeners();
    this.startTimer();
  }

  addEventListeners() {
    this.buttons = this.container.querySelectorAll('.answer-btn');
    this.buttons.forEach(btn => {
      btn.addEventListener('click', ()=>this.checkAnswer(btn));
    });

    this.keyListener = (e)=>{
      const keys = ['1','2','3','4'];
      if(keys.includes(e.key)){
        const idx = parseInt(e.key)-1;
        if(this.buttons[idx]) this.checkAnswer(this.buttons[idx]);
      }
    };
    document.addEventListener('keydown', this.keyListener);
  }

  removeEventListeners() {
    document.removeEventListener('keydown', this.keyListener);
  }

 startTimer() {
  const timerEl = this.container.querySelector('.timer-value');
  this.timerWarningSound = new Audio('audio/warning.mpeg');
  this.wrongSound = new Audio('audio/wrong.mpeg');

  this.timerInterval = setInterval(() => {
    this.timeRemaining -= 1;
    timerEl.textContent = this.timeRemaining;

    if (this.timeRemaining <= 5 && !this.warningPlayed) {
      this.timerWarningSound.play().catch(e => console.log("Audio warning play error:", e));
      this.warningPlayed = true;
    }
    if (this.timeRemaining <= 0) {
      clearInterval(this.timerInterval); 
      
      this.timerWarningSound.pause(); 
      this.timerWarningSound.currentTime = 0;

      this.wrongSound.play().catch(e => console.log("Wrong sound play error:", e));

      this.handleTimeUp(); 
    }
  }, 1000);
}


  stopTimer() {
    clearInterval(this.timerInterval);
  }

  handleTimeUp() {
    this.answered = true;
    this.removeEventListeners();
    this.highlightCorrectAnswer();
    setTimeout(()=>this.getNextQuestion(),1500);
  }

  checkAnswer(choiceElement) {
  if (this.answered) return;
  this.answered = true;
  clearInterval(this.timerInterval);
  if (this.timerWarningSound) {
    this.timerWarningSound.pause();
    this.timerWarningSound.currentTime = 0;
  }

  const selectedAnswer = choiceElement.dataset.answer;
  if (selectedAnswer.toLowerCase() === this.correctAnswer.toLowerCase()) {
    choiceElement.classList.add('correct');
    
    if(this.correctSound) this.correctSound.play();
    this.quiz.incrementScore();
  } else {
    choiceElement.classList.add('wrong');
    this.highlightCorrectAnswer();
    if(this.wrongSound) this.wrongSound.play();
  }
  setTimeout(() => this.getNextQuestion(), 1500);
}



  highlightCorrectAnswer() {
    this.buttons.forEach(b=>{
      if(b.dataset.answer === this.correctAnswer) b.classList.add('correct-reveal');
    });
  }

  getNextQuestion() {
    if(this.quiz.nextQuestion()){
      const nextQ = new Question(this.quiz, this.container, this.onQuizEnd);
      nextQ.displayQuestion();
    } else{
      this.container.innerHTML = this.quiz.endQuiz();
      const restartBtn = this.container.querySelector('#restartQuiz');
      if(restartBtn) restartBtn.addEventListener('click', this.onQuizEnd);
    }
  }
}
