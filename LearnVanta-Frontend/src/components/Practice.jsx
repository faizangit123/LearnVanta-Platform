import {Link} from 'react-router-dom';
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

const extras={
  'class-10':[
    ['Quadratics','How many real roots does x² + 4x + 5 = 0 have?',['None','One','Two'],0,'The discriminant is 4² − 4 × 5 = −4. A negative discriminant gives no real roots.'],
    ['Trigonometry','An acute angle has sine 3/5. What is its cosine?',['2/5','4/5','3/4'],1,'Use a right triangle with opposite side 3 and hypotenuse 5. The adjacent side is 4 by Pythagoras.']
  ],
  'class-11':[
    ['Sets','Two clubs have 8 and 9 members. If 3 belong to both, how many people are in at least one?',['17','20','14'],2,'Count the overlap once by subtracting 3 from the sum of 8 and 9.'],
    ['Functions','If f(x) = 2x and g(x) = x + 1, what is f(g(3))?',['8','7','6'],0,'Apply g first to get 4. Then double 4.']
  ],
  'class-12':[
    ['Derivatives','Which function has derivative 3x² + 2?',['6x','x³ + 2x','3x³ + 2'],1,'The power rule gives 3x² for the first term and 2 for the second.']
  ],
  'class-college':[
    ['Matrices','What is the determinant of the matrix with rows (3, 1) and (2, 4)?',['14','12','10'],2,'Subtract the product of the off-diagonal entries from the product of the diagonal entries. 12 − 2 = 10.'],
    ['Vectors','Which vector is perpendicular to (3, 4)?',['(4, −3)','(3, −4)','(4, 3)'],0,'The dot product is 3 × 4 + 4 × (−3) = 0.']
  ]
};
export default function Practice({course,full=false}){
  const [step,next]=useState(0);
  const [choice,choose]=useState(null);
  const [score,mark]=useState(0);
  const rows=problems[course]&&[...problems[course],...extras[course]];
  if(!rows)return null;
  if(step===rows.length)return <section className="practice" aria-live="polite">
    <div>Set complete</div><h2>{score} out of {rows.length} correct</h2>
    <button className="next-problem" onClick={()=>{next(0);mark(0);}}>Try again <ArrowRight size={17}/></button>
    <Link className="set-link" to={'/class/'+course}>Review the chapters <ArrowRight size={15}/></Link>
  </section>;
  const [topic,prompt,answers,correct,reason]=rows[step];
  return <section className="practice" id="practice" aria-label="Practice" aria-live="polite">
    <div>{full?'Question '+(step+1)+' / '+rows.length:'Quick practice'} <span>{topic}</span></div>
    {full&&<progress aria-label="Questions answered" max={rows.length} value={step+Number(choice!==null)}/>}
    <h2>{prompt}</h2>
    <div className="answers">{answers.map((text,i)=><button key={text} disabled={choice!==null} onClick={()=>{choose(i);if(i===correct)mark(score+1);}}
      className={choice===null?'':correct===i?'correct':choice===i?'incorrect':''}>
      {text}{choice!==null&&(correct===i?<Check size={16}/>:choice===i?<X size={16}/>:null)}
    </button>)}</div>
    {choice!==null&&<><p><strong>{choice===correct?'Correct. ':'Try this method. '}</strong>{reason}</p>
      <button className="next-problem" onClick={()=>{next(full?step+1:(step+1)%rows.length);choose(null);}}>{full&&step===rows.length-1?'See results':'Next question'} <ArrowRight size={17}/></button></>}
    {!full&&<Link className="set-link" to={'/practice?level='+course}>Full practice set <ArrowRight size={16}/></Link>}
  </section>;
}
