---
title: "I Built My First App. It Caught Fire. I Moved It."
date: 2026-12-15
description: "18 days, one hackathon app, a pager that paged the wrong people, 921 failed requests on a free plan, and a one-day move to AWS. Every mistake, with receipts."
tags: ["app-development", "postmortem", "aws", "supabase", "react-native"]
cover: "https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/01-cover-04591b34.png"
---
Hello Dear Reader, ZestyPesky here again.

Last time, I was breaking into other people's stuff for a CTF. This time I built something of my own. Then I broke it myself, in public, at 11 PM, in front of the exact people who were supposed to use it.

This is the story of **Hive**, my first ever app. It took 18 days to build. It fell over twice. I moved its entire backend to AWS in a single day. Then I spent a night trying to break it again and, for once, failed.

Some of this is a postmortem. Most of it is a confession.

![I built an app. It caught fire. I moved it.](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/01-cover-04591b34.png)

> **TL;DR, for people who read the last page of a mystery first**
>
> - I built Hive, a Slack-plus-PagerDuty app for our hackathon crew. It runs on Android as an app and on iPhone as a web app, with Supabase behind it.
> - On Dec 13 at 23:00, our crew ran a live test and everyone opened it at once. The free plan's tiny server choked: 921 failed requests, and the slowest requests took over three minutes. (Thankfully a test. The hackathon itself is in 2027.)
> - The next day I moved the backend to one small AWS server in Mumbai. It costs about $13.80 a month.
> - I replayed that night against the new server, minute by minute, then at 2× and 3× the traffic. Zero failures, once I fixed my own test script.
> - Along the way, my stress test paged a real human at 2 AM. I also found a hole that would let a stranger steal someone's invite. Lessons were learned. The hard way. Always the hard way.

## Chapter 0: Who let this person build an app?

Me. I let me.

Some context first. Our club runs a hackathon called SandBox v3.0. The organising crew is about 30 people across Tech, Ops, Media and Cultural. Until now, we ran everything on WhatsApp groups.

If you've ever tried to find one important message in a WhatsApp group with 400 unread, you already understand why I snapped.

On November 28, I asked a simple question. Could I build an internal app like Slack or Discord, with proper onboarding? And could it have PagerDuty-style alarms, so mentors get paged when a team needs help?

Here's the thing: I had never built an app. Not a to-do list. Not a calculator. Not even the classic "hello world but it's a button." I make things for the web, and I break things for fun (see: previous post). Mobile was a whole new continent, and I showed up without a map.

That made me the developer, the product manager, the QA team, the angry user and the person yelling "why is this broken," all at once.

Week one was mostly me typing complaints at my own code. I have preserved some of them for history.

![Things I actually typed](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/04-quotes-1aceb28a.png)

Yes, the second one is real. In my defence, it was 11 PM and I wanted an app, not a website.

## Chapter 1: What I was building

![What I was building: Hive](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/02-what-is-hive-2f6baf0e.png)

Hive does a handful of things:

- **Channels and DMs** for each committee, with mentions.
- **Roles:** leads, co-leads, members and mentors, each seeing only what they should.
- **Invite-only sign-in** with Google or a one-time email code. No invite, no entry.
- **Judging:** rubrics, plus a CSV import of the teams from Devfolio.
- **The pager.** This is the star of the show.

When a team needs a mentor, Hive rings that mentor's phone like an alarm clock until they press "acknowledge." If nobody answers, it escalates to the next person in line.

Remember the escalation feature. It comes back to bite me in Chapter 3.

## Chapter 2: "Why do I need Cloudflare Pages if this is an app?"

That's an actual question I asked on day one.

The first plan was a web app with web push notifications, hosted for free on Cloudflare Pages. Simple, cheap and sensible. I hated it. I wanted an **app**, the kind that lives on your phone and screams at you.

My entire architecture review was two words: "go native."

To be fair to the web version, it lived for 1 hour and 46 minutes. Its permission "checks" turned out to be tick-boxes that I ticked myself. They didn't ask the phone anything. I wanted proof from the phone itself, so the web version went in the bin.

By November 29, I had a Firebase project, a React Native app on my phone, and a phone that refused to make any noise at all.

Here is everything that stood between "send a page" and "a phone actually screams":

![The pager obstacle course](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/05-android-maze-a5df313a.png)

And here's the bug list from that one day, in the order I found them:

1. **Pages used the default notification sound.** I could easily mistake a page for a random notification and ignore it. That defeats the entire point of a pager.
2. **Notifications didn't arrive at all.** I ended up debugging over USB with my own phone plugged into my laptop, like a hospital patient.
3. **The unread badge said "new messages 7"** even after I'd opened and read every message. It was emotionally committed to the number 7.
4. **The phone's back button didn't work** on some screens. You had to use the in-app back button, like an animal.
5. **With the app open, everything arrived twice.** The in-app alert and the system notification showed up together.
6. **A page that arrived while you were using Hive** showed up as a normal notification, not the full-screen alarm.
7. **"Display over other apps" has three requirements,** and Android blocks some of them for apps you install outside the Play Store.

Oh, and about installing outside the Play Store. People had to turn off Play Protect first.

Fun fact: there's no non-suspicious way to say "please disable your phone's malware scanner so you can install my app." I tried several phrasings. They all sounded like a scam.

On November 30, I added in-app updates, so people didn't have to download a fresh APK for every release. That one decision saved me from a small mountain of "which file do I download?" messages.

By the end, the Android pager used everything Android would give me:

- high-priority push messages from Firebase;
- an alarm channel for the sound;
- a full-screen alert;
- Do Not Disturb access;
- a battery-saver check;
- a background service that loops the alarm until someone acknowledges it.

When it finally worked, a page reached my locked phone **232 ms** after the server sent it. I may have shouted.

**iPhones were a different story.** You can't just sideload an app onto an iPhone. On December 2, my two burning questions were "What is the workaround of this app for iPhone?" and, eight minutes later, "What kind of notifications can a PWA make?"

So iPhone users got the web app after all. Yes, the same web app I rejected on day one. Life is a circle.

## Chapter 3: My stress test paged a human

On November 30, I ran my first stress test: 100 fake users on the live project. I learned two things about the free plan that day. I couldn't change the rate limits for anonymous users, and I couldn't change the server size.

I made a mental note. I did not make a plan. This will matter later.

Chat was stalling under the load too. My proposed fix, verbatim: "I mean use kafka or some shi." What Hive actually got was a queue table in Postgres and a job that empties it every 2 seconds. Remember that job.

The same test found something worse. The server's scheduled paging calls had been rejected with a 401 ("unauthorised") **since launch**. The pager's scheduler had never worked once. Nobody noticed, because nobody had needed it yet.

Then came the night of December 1.

![My stress test paged a human](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/06-paged-me-f288b84d.png)

Around 2 AM, a test page stayed open a few minutes longer than it should have. The escalation chain did exactly what I'd built it to do:

1. Steps 1 and 2 rang test accounts. They were fake, so nobody answered.
2. Step 3 escalated to **all on-duty mentors**. One of them was a very real human, who was very asleep.
3. Step 4 escalated to Tech leadership. That's me.

So my phone started screaming at 2 AM because my own app was successfully reporting that my own test had gone unanswered.

The escalation logic worked perfectly. That was the problem.

The new rule, which I still follow today: **test pages close within seconds, and stress tests never touch a real person.** Not the mentors. Not me. Nobody with a pulse.

## Chapter 4: Beta testers are a gift (that hurts)

After the paging incident, I wiped the test data and sent out real invites. From December 3, testers started reporting bugs, and every report taught me something.

- **After the first alert, the app got stuck behind a red warning banner.** The alarm worked. The app just never let go of it.
- **Reactions and thread replies broke on iPhone.** The popup opened, then did nothing.
- **Android chat notifications didn't pop up** when the app wasn't open. Pages worked, but plain messages didn't.
- **In DMs, members could tag every channel and every person,** including ones they weren't supposed to see. Now you can only tag what's in your own team view.
- **The "new version" notification opened the website** instead of the app. Now an email link checks whether Hive is installed. If it is, the app opens and updates itself. If not, you get the website.
- **Opening a chat didn't scroll to the newest message.** It opened somewhere in the past, like a nostalgic friend.
- **Some screens wouldn't scroll on touch,** and the judging rubric screens had layout bugs.

By December 6, I'd shipped up to version 1.4.13. The sentence I typed most that week was "merge and release quietly." I said it so often it should be my LinkedIn headline.

## Chapter 5: The three-user outage (December 7)

On December 7, Hive slowed to a crawl with only a few people using it.

I'd already load-tested it with 60 to 70 fake users. So I typed, with feeling:

> "Wait a sec … how did this fuckup happen within 3 users only"

Then, a few minutes later, I came up with my genius backup plan:

> "can we ask for credits from supabase for this"

Spoiler: begging was not the fix.

![The three-user outage, and the free plan measured](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/07-diet-371575e0.png)

Here's what actually happened. I announced a new release. Everyone updated and opened the app at the same moment. The free plan's server has about 0.5 GB of memory. It ran out, started using the disk as emergency memory ("swapping"), and spent about 80% of its time waiting on the disk. Chat stalled.

Remember the 2-second job from Chapter 3? It kept a history of every run, and nothing ever cleaned it up. That history table was **58 MB, with 348,215 rows**. The whole database was 76 MB, and it held 110 messages. Three-quarters of my database was a diary of a job saying "done."

And my 60-to-70-user load test? It had measured speed, not memory. Three real users found the problem in one afternoon.

My fault, not the platform's. The app was chatty, and the server was tiny. So I put the app on a diet:

- Opening a chat went from 14 calls to 8.
- Going back to the chat list went from 5 calls to 0.
- Live subscriptions over four chat opens went from 108 to 4.
- A background job that ran every 2 seconds now runs once a minute.

The next release's update rush peaked at 422 requests a minute, with an average response of 68 ms. No stall.

Then I ran a test with 61 fake members. The server handled about 1,000 requests a minute at about 71 ms for 7 minutes, and all 16,287 message deliveries arrived.

## Chapter 6: "Converting to Pro is not an option right now"

On December 8, I asked all the questions a person asks when they're nervous:

- What would a 24-hour event cost?
- Should we switch from Supabase to Firebase? (No. Rewrite the backend a week before an event? No.)
- How many people can the free plan handle sending messages at once?
- "What are the events where the app might crash?"

My answer to upgrading, verbatim: "Converting to pro is not an option right now." Pro costs $25 a month. Remember that number for Chapter 12. So the decision was to squeeze every drop out of the free plan.

On December 9 and 10, I went after the database itself. It turned out my security rules were doing heroic amounts of pointless work:

- **Security checks ran a function once per row.** A list of 200 rows meant 200 function calls, every time.
- **The "who can see this profile" check scanned every message ever sent.** So the app got slower the more people chatted. Great design for a chat app.
- **Asking for a chat you weren't allowed into scanned that entire chat**, which took about a second. Any member could repeat it as often as they liked. Congratulations to me: I'd built a denial-of-service button with a nice UI.

All three are fixed now. Database tests prove that the new rules let exactly the same people see exactly the same things.

I also fixed two scary edge cases. On busy Wi-Fi, the app could sign people out when a session refresh got rate-limited. Now it keeps you signed in while the session can still be renewed. And some errors used to turn the whole screen white; now each screen recovers on its own.

Version 1.4.15's release note said it all: "stays signed in on busy Wi-Fi, recovers from screen errors, uses less data."

Then I measured the free plan's real limits, on the right side of the card above.

The big lesson that week: **my laptop lies.** With 100+ fake clients running on my Mac, the script reported the slowest requests at 4 to 25 seconds. The server's own logs showed 62 ms. The slowness was my laptop, not the server. At one point, a test "reproduced the stall," and I was ready to declare the free server dead. It was my laptop's Wi-Fi blinking for 20 seconds. From then on, I only trusted the server's own timings.

Feeling confident, I messaged the team on December 10. I said I'd pushed some optimisation updates. I asked the leads to pick a time when *everyone* could come online and stress-test the app live for 15 minutes. I added that I'd "already run synthetic loads," and that the p99 in the worst case went up to 6.2 seconds.

You can feel the foreshadowing from here, can't you?

## Chapter 7: 23:00, December 13

At 10:59 PM, people started joining the live test. I set up a loop to check the server logs every minute: requests, slow requests, errors. It fired 33 times. They were not a fun 33 minutes.

First, a definition, because it matters for the next chart. **p95** is the time within which 95% of requests finish. If p95 is 200 ms, only 1 request in 20 takes longer than that.

![p95 response time on Dec 13 vs the AWS replay](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/08-p95-93cd4ca6.png)

Here's the minute-by-minute story:

- **22:58 to 22:59:** a few hundred requests a minute. p95 around 200 ms. All fine.
- **23:00:** everyone opened Hive at once. **1,574 requests in one minute.** p95 was still 152 ms. For about 60 seconds, I thought I was a genius.
- **23:01:** p95 jumped to 126 **seconds**. The first 70 requests failed with "504," which means the gateway gave up waiting.
- **23:02 to 23:04:** 217, then 213, then 144 failures a minute. The p95 peaked at **198 seconds** at 23:04. That's over three minutes to load a chat.
- **23:05 to 23:08:** the failures slowly drained away as people gave up.
- **23:14 to 23:15:** a second, smaller wobble, with p95 up to about 16 seconds.
- **23:20:** back to normal.

The total: **921 failed requests**, 920 of them in eight minutes. For seven minutes, about 40% of all requests failed.

Three days earlier, I'd told the team the worst case was 6.2 seconds. The worst request that night took 200 seconds.

And the pager, the one feature the whole app exists for? Its endpoint failed 36% of its calls, and the escalation job failed 8 times.

The only good news: this wasn't the hackathon. It was our own test, which is exactly why you run one.

![How a free plan dies at a live event](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/09-doom-loop-4aa9a3ce.png)

Why did it get so bad? The same thing as December 7, but bigger. The tiny server ran out of memory and started swapping. Requests queued up behind each other. Phones waited, timed out, and retried, which added even more requests to the queue.

Retries are polite individually and catastrophic collectively.

## Chapter 8: The decision

At 23:20, with the graphs still fresh, I made the call:

> "I am hoping to switch from Supabase to AWS for App hosting"

My very next question was whether $100 of AWS credits would be enough. (It's plenty. See Chapter 12.)

I had three options:

| Option | Verdict |
| --- | --- |
| Upgrade the Supabase plan | Not possible for us at the time |
| Rewrite the backend on Firebase | A week before the event? Absolutely not |
| Run the same Supabase software on my own AWS server | Keep every line of app code, own the hardware |

Supabase is open source, so I could run the exact same stack myself. The app wouldn't even notice it had moved house.

The plan I wrote down that night was:

1. Start on a 2 GB server, then resize it to 4 GB on event day.
2. Keep the database on the same server.
3. Compress the database and send a backup to S3 every 6 hours.
4. Put it in Mumbai, the AWS region closest to us.

## Chapter 9: Moving day (December 14)

Moving day started with a fight I didn't expect. My AWS account sat under an organisation policy, literally named "RegionFloor," that blocked Mumbai and locked the account to Sydney. Sydney is lovely. It's also about 10,000 km from every single one of my users. Hence my very calm question: "Can't I change the server hosting to Mumbai?"

Once that was sorted, Hive was running on AWS about 19 hours after I first asked for a plan.

Here's what ended up running on the new server:

![What's on the box now](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/10-architecture-85bcb449.png)

In plain words:

- **One small ARM server** (a t4g.small: 2 CPUs, 2 GB of memory) in Mumbai.
- **Caddy** handles HTTPS. **Envoy** routes each request to the right service: sign-in, the database API, realtime chat, file storage or server functions.
- **Postgres** holds all of Hive's data. All 72 MB of it. Yes, the entire app's data would fit on a 2009 USB stick.
- **No SSH.** I reach the server through AWS's Session Manager, so there's no open login port for anyone to knock on.
- **Secrets are stored encrypted in AWS Parameter Store**, not in the code.
- **Push notifications** go out through the Firebase Admin SDK.
- I also updated Google sign-in to the new server's address and shipped the release that points the app at AWS.

The move had its own little fires:

- **The "we're moving" emails never arrived.** I'd rotated an exposed email key for safety, mid-move, and forgot production still used the old one. Great security, zero emails.
- **Everyone got signed out.** The new server signs sessions with a different key, so every old session was rejected until people signed in again.
- **26 of 29 Android phones stayed on the old app** that evening, still talking to the frozen old server. Weeks of "merge and release quietly" had trained everyone to ignore updates. I did this to myself.

For monitoring, I picked Grafana Cloud over AWS CloudWatch. The reason was very scientific: with CloudWatch, I'd need to log into the AWS console every time I wanted to see a graph. Now my dashboards are one bookmark away. AWS alarms still email me if memory, disk or backups go wrong, or if the server stops answering.

Backups go to S3 every 6 hours, and the server **automatically test-restores them**. A backup you've never restored is just a rumour.

At one point, I made myself go through "the entire AWS deployment, precisely what is deployed on the VM," line by line until I could explain it. I'd recommend it to anyone. If you can't explain what's on your server, you don't own a server. You own a mystery.

## Chapter 10: Replaying the worst night of my app's life

The new server was running. But "running" isn't the same as "survives 23:00." So I decided to replay December 13 against it, minute by minute, at the same request rate.

![The replay setup](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/11-replay-a4d36f11.png)

The setup:

- 95 fake members, each with 4 sessions, made 380 "phones."
- A rate limiter on my Mac sent exactly as many requests per minute as the real night had.
- All the safety rules from Chapter 3 applied. Writes only went to new test channels. No pages, no registered devices, no push notifications, no humans.

Before the server got a chance to fail, my test script failed. Repeatedly.

1. **Sign-in waited 5 minutes for every 25 accounts.** That was leftover free-plan logic from my old scripts.
2. **Then the script hit the sign-in service's speed limit** and kept waiting on refusals it had already recovered from.
3. **Run 1 stopped itself in minute 32.** My Mac's Wi-Fi blinked for about 30 seconds, so requests took 7.7 seconds to reach my laptop. The server had answered each one in 67 ms or less. My laptop lied again.
4. **The script said messages took 121 seconds to deliver.** Panic! Except it had started the stopwatch *before* the rate limiter's wait. The messages were fine. My stopwatch was not.
5. **The server's logs rotated under heavy load** and threw away part of the 2× run. My measuring tool deleted my measurements. Beautiful.

Once the script stopped embarrassing me, the results came in.

**Run 1 (the real night, at 1×):** all 39 minutes replayed within 2% of December 13's rate. The busiest minute's p95 was **16 ms**, compared to 198 seconds on the original night. No errors.

**Run 2 (2×):** 951 requests failed. My heart stopped. Then I looked closer.

![The bouncer problem](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/12-burst-c329a319.png)

The server wasn't overloaded. My script opened a brand-new secure connection for every waiting request, so hundreds of them arrived in the same second. Small AWS servers have a limit on network packets per second. AWS quietly dropped 10,349 packets before the server even saw them.

Think of a nightclub with one bouncer. A queue of regulars is fine. A crowd of 500 new faces arriving at once is a problem, no matter how big the club is inside.

This matters for the real event. If the venue Wi-Fi drops, every phone reconnects at once. That's exactly this burst.

**Run 3 (2× and then 3×):** the same burst, sent over 64 connections that stay open. **Zero failures.** The server's p95 stayed at or under 56 ms.

![How much more can it take?](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/13-headroom-ef332b61.png)

The CPU was boringly linear: 18% at 1×, 30% at 2× and 42% at 3×. If that line keeps going (it's a guess, not a test), the CPU hits 80% near 9,800 requests a minute.

Memory is the real limit. Free memory fell, and the swap only grew. So on event morning, I'll resize the server to 4 GB.

One more finding: Envoy checks the database API's health every 5 seconds, and each check builds the API's full description. That was 26% of all database time during run 1. Minor, so I left it. It's funny, though: a quarter of my database's work was asking "are you alive?"

## Chapter 11: Hacking my own app

I play CTFs for fun. I'd have found this next bug in somebody else's app in about ten minutes. In my own app, it took 16 days and a deliberate security review.

![The invite I could have given to anyone](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/14-security-fe9cd695.png)

**The hole:** Hive is invite-only. You get in if your email has an invite. But password sign-up was still switched on underneath, and new accounts were confirmed automatically.

So a stranger who knew an invited person's email could:

1. sign up with that email and any password they liked;
2. get confirmed automatically;
3. pass the invite check, because the email *did* have an invite;
4. walk in with that person's team and role.

**The fix:** password sign-up is now blocked at the front door. Caddy answers with a 403 ("Forbidden") before the request even reaches the sign-in service, with this message: "Hive is invite-only. Sign in with Google or an email code."

Both of the real ways in prove that you own the email address, so they still work exactly as before.

Note the sticky: just turning off auto-confirm would **not** have fixed it. The stranger's pre-set password would survive the real owner's confirmation. You have to shut the door, not just slow it down.

The same review tightened a few more bolts:

- Browsers are now told to always use HTTPS for Hive (HSTS).
- Email sign-in codes expire after 15 minutes, instead of an hour.
- Phone-number sign-in is off. We never used it, so it was just extra attack surface.
- The backup bucket keeps old versions, so one bad day can't overwrite every backup.

I checked the fix on the live server afterwards. Password sign-up returns a 403.

## Chapter 12: The receipt

After all that drama, here's the bill.

![The receipt](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/15-receipt-750dc31f.png)

- **So far:** $0.17 for the first 9.3 hours.
- **Per month:** about $13.80, or about $16.30 with 18% GST.
- **Event day:** resizing to 4 GB for the day adds about **thirteen cents**.

86% of the bill is "a computer exists" plus "it has a public IP address." Everything else rounds to almost nothing.

I spent a week refusing a $25-a-month upgrade. I ended up with a whole server for $13.80 a month. The fix cost less than a pizza.

## Chapter 13: Cleaning up after myself

A good guest cleans up. After the replay, I deleted:

- 100 test accounts;
- 30 test teams;
- 3 test channels;
- 749 test messages.

The 27 real members were untouched. I also checked that there were 0 test messages in real channels, 0 pages sent and 0 test devices registered.

## Where things stand now

![Eighteen days](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/03-timeline-85bebf5e.png)

This is how Hive runs today:

- **Server:** self-hosted Supabase on one small AWS server in Mumbai. It goes up to 4 GB on event morning.
- **Load:** tested at 3× the December 13 peak with zero failures.
- **Monitoring:** Grafana Cloud dashboards, plus AWS alarms for memory, disk, missed backups and a server that stops answering.
- **Backups:** every 6 hours to S3, versioned, and restore-tested automatically.
- **Sign-in:** Google or an email code. Password sign-up is blocked at the front door.
- **Stress tests:** test-only channels, no pages, no devices, no humans. Test pages close within seconds.
- **Releases:** in-app updates on Android. "Merge and release quietly" has been retired, for reasons explained in Chapter 9.

Still on my list before the hackathon:

- **Test paging escalation on the new server.** On moving day I said, and I quote, "Don't worry about paging and all, will test it later." About a paging app.
- **Get every phone onto the new version.** Loudly, this time.

## Notes to past me

![Notes to past me](https://raw.githubusercontent.com/Z35Tyyyy/blog_blob/main/content/images/first-app-caught-fire/16-lessons-0dfd1d5a.png)

If you're building your first app, here's the short version:

1. **Test the stampede, not the stroll.** Real people don't arrive gradually. They arrive at 23:00 sharp, all at once, right after you announce something.
2. **Measure on the server.** Your laptop is a liar under load.
3. **Never let a test touch a human.** Especially not at 2 AM. They remember.
4. **Free plans are for building, not for events.** Budget for the busiest hour, not the average day.
5. **Reuse connections.** A crowd of new handshakes is a DDoS you scheduled yourself.
6. **Review your own security like it's someone else's app.** Be as mean to it as you'd be in a CTF.
7. **Know your bill.** $13.80 a month is a lot cheaper than another night of 504s.

Eighteen days ago, I asked, "why do I need Cloudflare Pages if this is an app?" Today I can explain packet allowances, swap, connection pooling and auth edge cases. I learned every one of them by breaking something first.

Would I recommend this learning method? No. Would I do it again? Already planning the next one.

See you at SandBox v3.0. If Hive pages you, it's real this time.

Probably.

