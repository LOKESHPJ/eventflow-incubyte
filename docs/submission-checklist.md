# Submission checklist

Everything in the repository is complete. These are the remaining account-level actions.

## 1. GitHub About — done

Description and topics are already set on the repository. Website remains empty until a public
deployment exists.

## 2. Social preview (2 minutes)

The image is in the repository, not on your desktop:

```
https://raw.githubusercontent.com/LOKESHPJ/eventflow-incubyte/master/docs/screenshots/social-preview.png
```

Download it → **Settings → General → Social preview → Edit** → upload.

## 3. Release — done

Tag `v1.7.0-seating` is pushed. Current release notes are in
[docs/release-v1.7.0.md](release-v1.7.0.md).

## 4. ChatGPT history — done

The original ChatGPT conversation is linked publicly in
[`prompts/chatgpt-session.md`](../prompts/chatgpt-session.md):
<https://chatgpt.com/share/6b1b8ec7-265c-83e8-8387-10773f9d4429>.

Verify it opens in a private browser window. If the link is later disabled, create a fresh public
share link and replace the link in `prompts/chatgpt-session.md`.

## 5. Submit (5 minutes)

- Repository: <https://github.com/LOKESHPJ/eventflow-incubyte>
- Bundle fallback: `C:\Users\acer\Downloads\Lokesh-P-J.bundle`
- Google form: paste the repository link and the answer drafts already prepared.

## 6. Public deployment — done

Live on Render's free plan:
**<https://eventflow-incubyte.onrender.com>**

The service builds the same-origin container and seeds the demo catalogue on first boot. The free
instance sleeps after inactivity, so the first request can take up to a minute. For persistent
PostgreSQL, apply the blueprint in `render.yaml`; the current free demo uses SQLite inside the
container, so its data resets on redeploy.

## Final checks

- [x] `master` pushed, CI green
- [x] 58 backend tests at 92%, 36 frontend tests
- [x] Production build succeeds
- [x] Screenshots, test report, requirement matrix, market scan, ChatGPT link
- [x] Annotated tag `v1.7.0-seating`
- [x] Verified bundle at `C:\Users\acer\Downloads\Lokesh-P-J.bundle`
- [x] About description/topics set
- [x] Live Render URL: <https://eventflow-incubyte.onrender.com>
- [ ] Social preview uploaded
- [x] Release body published
- [x] ChatGPT share link added
- [ ] Form submitted
