import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test.beforeEach(async ({page}) => {
  // Do not depend on ads, third-party media or email providers in CI.
  await page.route('https://**/*', route => route.abort());
  page.on('pageerror', error => { throw error; });
});

for (const width of [320, 375, 768, 1180, 1366]) {
  test('public catalog and lesson at ' + width, async ({page}, info) => {
    await page.setViewportSize({width, height: 844});
    for (const [path, target] of [
      ['/', '.pins a'],
      ['/classes','main a[href="/class/class-11"]'],
      ['/class/class-11','main a[href="/chapter/ch-math11-sets"]'],
      ['/subject/math-11','main a[href^="/chapter/"]'],
      ['/chapter/ch-math11-sets','main a[href="/video/vid-math11-1"]'],
      ['/videos','main a[href^="/video/"]'],
      ['/search?q=sets','main a[href="/video/vid-math11-1"]'],
      ['/video/vid-math11-1?t=15','iframe[src*="WbWlUUkjJVQ"][src*="start=15"]'],
    ]) {
      await page.goto(path, {waitUntil:'domcontentloaded'});
      await expect(page.locator(target).first(),path).toBeVisible();
      await expect(page.locator('.catalog-status')).toHaveCount(0);
      if (path === '/') {
        await page.getByRole('button',{name:'College',exact:true}).click();
        await expect(page.locator('.topic-index')).toContainText('Matrices');
        await expect(page.locator('.levels button')).toHaveCount(4);
        await expect(page.locator('main')).not.toContainText(/physics|chemistry|video/i);
        await expect(page.locator('main iframe, main video, main a[href^="/video/"]')).toHaveCount(0);
        await page.getByRole('button',{name:'Class 10',exact:true}).click();
        await page.waitForTimeout(850);
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => window.scrollTo(0,0));
      }
      if (path === '/' && width === 768) {
        await page.getByRole('button',{name:'Toggle theme'}).click();
        await expect(page.locator('.dark').first()).toBeVisible();
      }
      if (path === '/' && width === 375) {
        const toggle = page.getByRole('button',{name:'Toggle menu'});
        await toggle.click();
        await expect(page.getByRole('link',{name:'Practice',exact:true}).first()).toBeVisible();
        await toggle.click();
      }
      await expect(page.locator('main')).not.toContainText(/NaN|undefined/);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect.soft(overflow, path).toBeLessThanOrEqual(1);
      if (path === '/' || path.startsWith('/video/')) await page.screenshot({animations:'disabled',path:info.outputPath(path === '/' ? 'home.png' : 'lesson.png')});
    }
  });
}

test('fallback lists genuine starter lessons when the catalog is unreachable', async ({page}) => {
  await page.route('**/api/v1/content/**', route => route.abort());
  await page.goto('/videos');
  await expect(page.locator('.catalog-status')).toBeVisible();
  await expect(page.locator('main a[href^="/video/"]').first()).toBeVisible();
});

test('a learner can sign up, save a lesson and find their notes again', async ({page}) => {
  const email = randomUUID() + '@example.com';
  const password = randomUUID() + 'aB3!';
  await page.goto('/register');
  for (const [name,value] of Object.entries({name:'Test learner',email,password,confirmPassword:password})) {
    await page.locator('input[name="' + name + '"]').fill(value);
  }
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL('http://127.0.0.1:5181/');
  await page.goto('/video/vid-math11-1');
  await page.getByRole('button',{name:'Save',exact:true}).first().click();
  await expect(page.getByRole('button',{name:'Saved', exact:true}).first()).toBeVisible();
  await page.getByRole('button',{name:'Add Note', exact:true}).click();
  await page.locator('.add-note-form textarea').fill('Review Venn diagrams');
  await page.getByRole('button',{name:'Save Note'}).click();
  await expect(page.locator('.note-item').first()).toContainText('Review Venn diagrams');
  await page.goto('/notes');
  await expect(page.getByText('Review Venn diagrams').first()).toBeVisible();
  await page.goto('/playlists');
  await page.getByRole('button', { name: 'New Playlist' }).click();
  await page.getByPlaceholder('My awesome playlist').fill('Exam revision');
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByText('Exam revision').first()).toBeVisible();
  await page.goto('/profile');
  const name = page.locator('main form input').first();
  await expect(name).toHaveValue("Test learner");
  await name.fill("Updated learner");
  await page.locator('main form button[type=submit]').first().click();
  await expect(page.getByText("Profile updated successfully!")).toBeVisible();
  await page.reload();
  await expect(name).toHaveValue("Updated learner");
  for (const path of ['/favorites','/history']) {
    await page.goto(path);
    await expect(page.locator('main a[href="/video/vid-math11-1"]').first()).toBeVisible();
  }
});

test('stopping a lesson saves the timestamp for guests and signed-in learners', async ({page}) => {
  await page.addInitScript(() => {
    window.YT = {
      PlayerState:{PLAYING:1,PAUSED:2,ENDED:0},
      Player:class {
        constructor(frame,{events}){
          window.reportPause=seconds=>events.onStateChange({data:2,target:{getDuration:()=>200,getCurrentTime:()=>seconds}});
        }
        destroy(){delete window.reportPause;}
      }
    };
  });
  const lesson='/video/vid-math11-1';
  const visitAndPause=async seconds=>{
    await page.goto(lesson);
    await page.waitForFunction(()=>!!window.reportPause);
    await page.evaluate(t=>window.reportPause(t),seconds);
    await expect(page.locator('.lv-progress')).toContainText(seconds/2+'%');
  };
  await visitAndPause(46);
  await page.goto('/continue-watching');
  await expect(page.locator('.study-row').first()).toContainText('23%');
  await page.locator('.study-row a').first().click();
  await expect(page.locator('iframe[src*="start=46"]')).toBeVisible();
  await page.reload();
  await expect(page.locator('iframe[src*="start=46"]')).toBeVisible();
  await page.goto('/register');
  const email=randomUUID()+'@example.com',password=randomUUID()+'aB3!';
  for(const [field,value] of Object.entries({name:'Test learner',email,password,confirmPassword:password})) await page.locator('[name="'+field+'"]').fill(value);
  await page.getByRole('button',{name:'Create account',exact:true}).click();
  await expect(page.getByRole('button',{name:'Account menu'})).toBeVisible();
  const synced=page.waitForResponse(r=>r.url().includes('/progress/') && r.request().method()==='POST' && r.ok());
  await visitAndPause(80);
  await synced;
  await page.goto('/progress');
  await expect(page.locator('.study-row').first()).toContainText('40%');
  await page.locator('.study-row a').first().click();
  await expect(page.locator('iframe[src*="start=80"]')).toBeVisible();
  await page.reload();
  await expect(page.locator('iframe[src*="start=80"]')).toBeVisible();
  await page.getByRole('button',{name:'Account menu'}).click();
  const signedOut=page.waitForResponse(r=>r.url().includes('/logout/')&&r.ok());
  await page.getByRole('button',{name:'Sign out'}).click();
  await signedOut;
  await page.goto('/notes');
  await expect(page).toHaveURL(/login/);
  await page.locator('[name="email"]').fill(email);
  await page.locator('[name="password"]').fill(password);
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/notes/);
});

test('maths levels, interactive surface and responsive account screens',async({page},info)=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await expect(page.getByRole('button',{name:'Play animation'})).toBeVisible();
  await page.getByRole('button',{name:'Class 12',exact:true}).click();
  await expect(page.locator('.pins a')).toHaveCount(3);
  for(const level of ['10','11','12','college']){
    await page.goto('/class/class-'+level);
    await expect(page.locator('.syllabus-list a').first()).toBeVisible();
    await expect(page.locator('main')).not.toContainText(/chemistry|physics|undefined/i);
  }
  for(const width of [375,1366]){
    await page.setViewportSize({width,height:844});
    for(const path of ['login','register','forgot-password','reset-password','verify-email','videos','class/class-10']){
      await page.goto('/'+path);
      await expect(page.locator('h1').first()).toBeVisible();
      await page.evaluate(()=>document.fonts.ready);
      expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),path).toBeLessThanOrEqual(1);
      if(['login','register','videos','class/class-10'].includes(path)) await page.screenshot({path:info.outputPath(path.replace('/','-')+width+'.png'),animations:'disabled'});
    }
  }
});

for(const mode of ['normal','fallback']){
  test('topic map rotation, animation and reset with '+mode+' graphics',async({page})=>{
    if(mode==='fallback') await page.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type==='webgl2'?null:original.call(this,type,...args);
      };
    });
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/');
    const stage=page.locator('.plot-canvas');
    if(mode==='fallback')await expect(stage).toHaveAttribute('data-graphics','canvas');
    const snapshot=async()=>{
      // Exclude the focus outline and the overlaid reset button's hover state.
      const rect=await stage.boundingBox();
      return page.screenshot({clip:{x:rect.x+20,y:rect.y+25,width:rect.width-40,height:rect.height-115}});
    };
    await page.evaluate(()=>document.fonts.ready);
    await expect(stage.locator('canvas')).toBeVisible();
    await page.waitForTimeout(750);
    const first=await snapshot();
    await stage.press('ArrowLeft');
    await expect.poll(async()=>first.equals(await snapshot())).toBe(false);
    await page.getByRole('button',{name:'Reset view'}).click();
    await expect.poll(async()=>first.equals(await snapshot())).toBe(true);
    await page.getByRole('button',{name:'Play animation'}).click();
    const moving=await snapshot();
    await expect.poll(async()=>moving.equals(await snapshot())).toBe(false);
    await page.getByRole('button',{name:'Pause animation'}).click();
    await page.locator('.pins a span').first().click();
    await expect(page).toHaveURL(/chapter\/ch-math10-quadratics/);
  });
}

test('practice tracks the selected class and gives worked feedback',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'College'}).click();
  await page.getByRole('link',{name:'Practice',exact:true}).click();
  await expect(page).toHaveURL(/practice\?level=class-college/);
  await expect(page.locator('.practice')).toBeInViewport();
  await page.getByRole('slider').fill('1.5');
  await expect(page.locator('.readout')).toContainText('1.5');
  await page.getByRole('button',{name:'(4, −2)'}).click();
  await expect(page.locator('.practice')).toContainText('Correct.');
  await page.getByRole('button',{name:'Next question'}).click();
  await expect(page.locator('.practice')).toContainText('matrix');
  await page.getByRole('button',{name:'2 × 2'}).click();
  await expect(page.locator('.practice')).toContainText('3 rows and 5 columns');
});

test('guest study tools, moderated comments and account boundaries',async({page})=>{
  await page.emulateMedia({colorScheme:'dark'});
  await page.goto('/video/vid-math11-1');
  await expect(page.locator('html')).toHaveClass(/light/);
  await page.getByRole('button',{name:'Save',exact:true}).first().click();
  await page.getByLabel('Comment',{exact:true}).fill('How can I represent this union?');
  await page.getByRole('button',{name:'Post comment'}).click();
  await expect(page.locator('.discussion article').first()).toContainText('Awaiting review');
  await page.reload();
  await page.getByRole('button',{name:'Delete comment'}).first().click();
  await expect(page.locator('.discussion article')).toHaveCount(0);
  for(const path of ['/history','/favorites']){
    await page.goto(path);
    await expect(page.locator('.study-row a')).toHaveCount(1);
    await page.locator('.study-row button').click();
    await expect(page.locator('.study-empty')).toBeVisible();
  }
  await page.goto('/playlists');
  await page.getByRole('button',{name:'New Playlist'}).click();
  await page.getByPlaceholder('My awesome playlist').fill('My revision');
  await page.locator('form button[type="submit"]').click();
  await page.reload();
  await expect(page.getByText('My revision').first()).toBeVisible();
  await page.goto('/video/vid-math11-1');
  await page.getByTitle('Add to playlist',{exact:true}).click();
  const list=page.getByRole('button',{name:/My revision/});
  await list.click();
  await expect(list).toHaveAttribute('aria-pressed','true');
  await page.goto('/playlists');
  await page.getByText('My revision',{exact:true}).first().click();
  await expect(page.locator('main a[href="/video/vid-math11-1"]').first()).toBeVisible();
  for(const path of ['/progress','/notes']){
    await page.goto(path);
    await expect(page).toHaveURL(/login/);
  }
});

test('classes, lessons and practice open while the API is stalled',async({page})=>{
  await page.setViewportSize({width:320,height:760});
  await page.route('**/api/v1/**',()=>{});
  for(const [path,target] of [['classes','.class-card'],['practice','.workbench'],['class/class-10','.lv-row'],['videos','main a[href^="/video/"]'],['video/vid-math11-1','iframe']]){
    await page.goto('/'+path,{waitUntil:'domcontentloaded'});
    await expect(page.locator(target).first()).toBeVisible({timeout:4000});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  }
});
