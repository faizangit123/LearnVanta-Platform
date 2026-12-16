import {useState} from 'react';
import {ArrowRight,Check,X} from 'lucide-react';

const problems={
  'class-10':[
    ['Quadratic equations','Which pair solves x² − 5x + 6 = 0?', ['−2 and −3','2 and 3','1 and 6'],1,'Factor the expression as (x − 2)(x − 3). Either factor can equal zero.'],
    ['Trigonometry','What is sin 30° + cos 60°?',['1','½','√3'],0,'Both ratios equal ½. Adding the two halves gives 1.']
  ],
  'class-11':[
    ['Sets','If A = {1, 2, 4} and B = {2, 3, 4}, what is A ∩ B?',['{1, 3}','{2}','{2, 4}'],2,'An intersection keeps only the elements that appear in both sets.'],
    ['Functions','If f(x) = x² − 1, what is f(−3)?',['−10','8','10'],1,'Squaring −3 gives 9. Subtract 1 to get 8.']
  ],
  'class-12':[
    ['Calculus','What is the slope of y = x² at x = 3?',['6','9','3'],0,'The derivative is 2x. Substituting 3 gives a slope of 6.'],
    ['Integrals','What is the area under y = 2x from 0 to 2?',['2','4','8'],1,'The triangle has base 2 and height 4. Its area is ½ × 2 × 4 = 4.'],
    ['Limits','As x approaches 1, what does (x² − 1) / (x − 1) approach?',['0','1','2'],2,'For x ≠ 1 the quotient simplifies to x + 1, which approaches 2.']
  ],
  'class-college':[
    ['Vector spaces','Which vector is parallel to (2, −1)?',['(1, 2)','(4, −2)','(2, 1)'],1,'Multiplying both coordinates by 2 gives (4, −2).'],
    ['Matrices','A 3 × 2 matrix multiplies a 2 × 5 matrix. What size is the result?',['3 × 5','2 × 2','5 × 3'],0,'The inner dimensions match. The product has 3 rows and 5 columns.']
  ]
};

export default function Practice({course}){
  const [step,next]=useState(0);
  const [choice,choose]=useState(null);
  const rows=problems[course];
  if(!rows)return null;
  const [topic,prompt,answers,correct,reason]=rows[step];
  return <section className="practice" id="practice" aria-label="Practice" aria-live="polite">
    <div>Quick practice <span>{topic}</span></div>
    <h2>{prompt}</h2>
    <div className="answers">{answers.map((text,i)=><button key={text} disabled={choice!==null} onClick={()=>choose(i)}
      className={choice===null?'':correct===i?'correct':choice===i?'incorrect':''}>
      {text}{choice!==null&&(correct===i?<Check size={16}/>:choice===i?<X size={16}/>:null)}
    </button>)}</div>
    {choice!==null&&<><p><strong>{choice===correct?'Correct. ':'Try this method. '}</strong>{reason}</p>
      <button className="next-problem" onClick={()=>{next((step+1)%rows.length);choose(null);}}>Next question <ArrowRight size={17}/></button></>}
  </section>;
}
