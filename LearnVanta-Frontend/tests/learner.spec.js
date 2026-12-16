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
      ['/', 'main a[href^="/video/"]'],
      ['/classes','main a[href="/class/class-11"]'],
      ['/class/class-11','main a[href="/subject/math-11"]'],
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
        await page.getByRole('button',{name:'Physics',exact:true}).click();
        await expect(page.locator('.lesson-caption').first()).toContainText('Physics');
        await page.getByRole('button',{name:'All',exact:true}).click();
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
        await expect(page.getByRole('link',{name:'All Videos',exact:true}).first()).toBeVisible();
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
