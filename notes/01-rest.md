# REST, or how to build something nobody is in charge of

*A walk through chapter 5 of "Learning API Styles" by Lukasz Dynowski and Marcin Dulak (O'Reilly). You don't need the book to follow it. The comparisons and little stories are mine. Facts that aren't in the chapter carry the tag `[beyond chapter]`, and so does everything about our own [weather-api](../weather-api/README.md).*

1. [A machine without an owner](#1-a-machine-without-an-owner)
2. [Giving things names](#2-giving-things-names)
3. [What happens when you press Enter](#3-what-happens-when-you-press-enter)
4. [Let's invent the rules ourselves](#4-lets-invent-the-rules-ourselves)
5. [The rule almost nobody follows](#5-the-rule-almost-nobody-follows)
6. [Choosing good addresses](#6-choosing-good-addresses)
7. [The reply that never came](#7-the-reply-that-never-came)
8. [How to recognise someone you've forgotten](#8-how-to-recognise-someone-youve-forgotten)
9. [The life of a city](#9-the-life-of-a-city)
10. [Writing the contract down](#10-writing-the-contract-down)
11. [So, is it any good?](#11-so-is-it-any-good)
12. [Now you explain it](#12-now-you-explain-it)
13. [Tables to look things up](#13-tables-to-look-things-up)

---

## 1. A machine without an owner

Think about how strange the web is. Somebody in Osaka writes a browser. Somebody in Toronto sets up a server. They have never met, they've never exchanged an email, they don't even know that the other one exists. And yet the browser can talk to the server on the first try. Now multiply that by the whole planet. Around a billion websites, programs of every age and quality, machines appearing and disappearing every second, and not one person who has a drawing of the whole thing.

If you hired an engineer and asked for a machine like that, they would tell you it can't be done. Who coordinates the updates? What happens when a million people show up at once at a place that expected ten? You'd need a plan, and a planner, and a big meeting.

But there it is, and it works. So the interesting thing to ask is what makes it work, and whether we can use the same trick on purpose.

Roy Fielding asked that in his Ph.D. dissertation in the year 2000. He had a wonderful name for one of the difficulties: *anarchic scalability*. It means that a system has to keep working even when it gets load that nobody planned for, because on the internet nobody is in a position to plan it. The parts must also be replaceable one at a time, since you can't switch off the world for an upgrade. And you want to be able to slip helpers in between, machines that store copies or pass messages along, without asking anybody's permission.

He wrote down a small set of rules that a system can follow to get those properties, and called the result **Representational State Transfer**, or **REST**. It's an ugly name for a rather pretty idea, and in a few pages you'll be able to take the name apart and see that it means exactly what it says.

Here is the whole idea in one breath: *if every request names a thing, says what to do with it, and brings along everything needed to understand it, then any server can answer it, and anybody in between can keep a copy of the answer.* Everything else in this chapter comes out of that.

## 2. Giving things names

When we program, we think in actions. We write `createCity()` and `getForecast()`, and each new action gets a new name. That works nicely inside one program. But imagine that every website invented its own actions. Your browser would have to learn a new vocabulary for each site it visited: this one says `fetchPage`, that one says `showDocument`, the third one says `getHtmlPlease`. The browser in Osaka would be lost.

So we turn it around. We'll keep the list of actions very short and the same for everyone, and we'll put all the variety into the *things*. REST calls such a thing a **resource**, and it is very generous about what counts. A document is a resource, and so is an image. The number zero can be one. The book points out that even a person can be one, and you certainly can't download a person.

That last example ought to bother you a little. If the resource is a person, or the city of Istanbul, what comes through the cable?

A description does. We send something like this:

```json
{ "name": "Istanbul", "country": "Turkey", "latitude": 41.0082, "longitude": 28.9784 }
```

That is a **representation** of Istanbul. The city itself stays where it is, with its ferries and its fifteen million people. You could represent the same city as an HTML page for a human reader, or as a photograph. The thing is one, and its descriptions are many. Each description says what format it is in, using a label called a **media type**: `application/json` for the text above, `text/html` for a web page, `image/png` for a picture. There are more than 1,600 official ones.

Now look at the ugly name again. Client and server pass *representations* back and forth, and in doing so they *transfer* the *state* of things. Representational State Transfer. It says what it does.

One more distinction, because it will matter when we start keeping copies. Some resources are the same for everybody, like the logo of a site. The book calls those **static**. Others are made up freshly for whoever asks. The address `/user/profile` is the same for you and for me, but you had better not get to see mine. Those are **dynamic**.

### Where it is, and what it's called

If we want to talk about things, we have to be able to point at them. The pointer is called a **URI**, a Uniform Resource Identifier, and there are two different ways to point.

Suppose I want to tell you about a book. I can say "it's in the city library, second floor, third shelf from the left." That's very practical, because you can walk there and take it. But if the librarian rearranges the shelves, my description is worthless. Or I can say "it's the one with ISBN 978-1-098-15399-1." That will be right forever, in every library, but it doesn't tell you where to go.

The first kind is a **URL**, a *locator*, such as `https://example.com/rfc3986.txt`. It says where the thing is and how to get at it. The second kind is a **URN**, a *name*, such as `urn:isbn:978-1-098-15399-1`. Both are URIs. In daily life you will meet URLs nearly all the time, and some of them don't look like web addresses at all: `mailto:John.Doe@example.com` is one too, since it tells you how to reach John.

A URL looks like a jumble of punctuation until you see that each piece answers a separate question:

```text
http://www.example.com:80/blog/2025/search?tag=api&sort=date#latest
```

How do we talk? With `http`. To which machine? `www.example.com`. Which program on that machine? The one listening on port `80`. (You rarely see the port, because each protocol has a usual one, and if you leave it out, that's the one you get.) Which thing do we want? `/blog/2025/search`. Any wishes about it? Yes: `tag=api` and `sort=date`. And where in the result should we look? At the part called `latest`.

That last piece, after the `#`, has a funny property. The browser never sends it. It keeps it to itself and uses it to scroll to the right spot, so a server has no idea which part of a page you wanted to see. `[beyond chapter]`

## 3. What happens when you press Enter

You type `http://example.com/index.html` and press Enter, and a moment later there's a page. Let's slow that moment down.

The first problem is that computers on the internet don't find each other by name. They use numbers. So your browser has to look up the name first, the way you'd look up a friend's phone number. It asks a DNS server, "What's the number for `example.com`?" and gets back `93.184.215.14`.

Now it knows where to call, but it shouldn't start talking yet. Messages on the internet can get lost, or arrive twice, or in the wrong order. A protocol called TCP takes care of that, and it begins with a small ceremony. Your computer says "can you hear me?" (`SYN`). The other one says "yes, can you hear me?" (`SYN ACK`). And yours says "yes" (`ACK`). Three messages, and both sides know that the line works in both directions.

Only now comes the thing you wanted in the first place:

```mermaid
sequenceDiagram
    participant C as Your browser
    participant D as DNS
    participant S as example.com
    C->>D: What is the address of example.com?
    D-->>C: 93.184.215.14
    C->>S: SYN
    S-->>C: SYN ACK
    C->>S: ACK
    C->>S: GET /index.html
    S-->>C: 200 OK, and the page
    Note over C,S: Then both sides hang up
```

And what do they say to each other? You might expect something terribly technical. But in HTTP/1.1 it's plain text, and you can read it:

```http
GET /index.html HTTP/1.1
Host: example.com
User-Agent: curl/8.5.0
Accept: */*
```

"Please get me `/index.html`. I'm asking the host `example.com`. I'm a program called curl, version 8.5.0, and I'll take any format." The server answers in the same style:

```http
HTTP/1.1 200 OK
Content-Length: 1256
Content-Type: text/html; charset=UTF-8

<html><h1>Example Domain</h1></html>
```

"All right, here it is. It's 1,256 bytes long, and it's HTML." Then there's an empty line, which means that the introduction is over, and then comes the page itself. (I've shortened it, so don't count the bytes.) You could type such a request by hand, and people do that to see what's wrong with a server. Later versions, starting with HTTP/2, pack the same conversation into a binary form that's quicker for machines and useless for eyes.

I like that HTTP doesn't care at all what the two programs are. One can be written in C and thirty years old, the other in TypeScript this morning. If both stick to the format, they understand each other. That's how Osaka gets to talk to Toronto.

## 4. Let's invent the rules ourselves

I could now give you Fielding's six rules as a list, and you'd nod and forget them by dinner. (There is a list at the end, for looking things up.) It's more fun to pretend that nobody has told us, build a little weather service, and watch it get into trouble. You'll find that we come up with the rules by ourselves.

### Two programs instead of one

We begin with a single program that stores the weather and also draws it on the screen. It's fine until someone wants it on a phone. Now we'd have to take the thing apart, because the drawing has to change and the storing doesn't.

So we split it. One program, the *client*, shows things. The other one, the *server*, looks after them. They only meet at the messages they exchange, and as long as those stay the same, we can rewrite one side completely and the other will never know. That's rule one, **client-server**.

### The trouble with a good memory

Our server is friendly. Ana asks for the list of cities and gets the first page. Then she says "next page, please," and since the server remembers that Ana was on page 1, it sends page 2. Very pleasant.

Then we become popular, and one server isn't enough. We buy a second one and put a machine in front that sends each request to whichever server is less busy. Ana gets page 1 from server A and asks for the next page. This time her request lands on server B.

And server B says: next page of *what*? Who are you?

You could try to fix this. You could make sure that Ana always gets sent to server A. But then, if A is swamped while B has nothing to do, B can't help. And if A crashes, everything it remembered about Ana is gone. You could have the servers tell each other everything they remember, but then they spend their days gossiping, and the more servers you add, the more gossip there is.

There's a much simpler way out, and it looks almost like giving up. The server stops remembering. Ana has to say what she means each time: "Page 2 of the cities, please." This request makes sense to server A, to server B, and to a server that was switched on three seconds ago.

It's like a bank where you carry a folder with all your papers. In the old bank, one clerk knew your whole story, and if that clerk was ill, you came back tomorrow. In the new bank any clerk can help you, because the story is in the folder. When the queue gets long, the bank opens five more counters, and nobody has to be introduced to anybody.

That's rule two, and it's the heart of the thing: interactions are **stateless**. Every request contains all the information needed to understand it.

Now be careful, because the word misleads people. The bank still keeps your *money*. Our server still stores cities, and if you add one it had better be there tomorrow. What it forgets is the *conversation*, the "as I was saying a minute ago." And we do pay for this. The folder has to be carried on each visit, so every request is bigger than it would have to be. And if you want something like a shopping cart, which *is* a kind of memory, it has to be kept somewhere, usually by the client.

### Don't do the same work twice

Suppose a hundred people ask for the list of cities within half a minute. The list hasn't changed. Without any cleverness, we go to the database a hundred times and get the same answer a hundred times. It would be sensible to do it once and keep a copy.

But who's allowed to keep a copy, and for how long? If somebody between us and Ana stores her private profile and hands it to Ben, we have a scandal. The one who knows what may be copied is the server that made the answer, so the answer has to say so. That's rule three: a response states whether it's **cacheable**.

Look at how nicely that fits with the previous rule. A copy of the answer to "next page, please" would be useless, since it means something different each time. A copy of the answer to "page 2 of the cities" is useful for everybody who asks the same thing. Being stateless made the questions complete, and complete questions can have reusable answers.

### One language for everybody

By now there are machines in the middle that keep copies. They've never heard of our weather service. How can they know that one request only reads something, while another one deletes a city?

They can only know if everybody uses the same few verbs in the same way. `GET` means "give me," at our place and at every other place in the world. So a storage machine in Frankfurt can handle our traffic without knowing what a city is. This is rule four, the **uniform interface**, and it is the reason why we made the list of actions so short back in section 2.

Fielding splits this rule into four parts. Things are identified by addresses. You change them by sending representations. Every message contains what you need to understand it, which is why there's a `Content-Type` label on it. And the fourth part is odd enough to deserve its own section, so let me keep you waiting for a moment.

### Strangers in the middle

If each part only talks to its neighbour, then the client doesn't know what's behind the machine it's talking to. It may be the real server, or something that stores copies, or a gateway that forwards messages. So we can insert such helpers whenever we like, and no one has to be told. That's rule five, a **layered system**. It isn't completely free: every stop on the way takes a little time.

### Sending a program instead of an answer

The last rule is optional. The server may send some code for the client to run. If you've ever used a website with JavaScript on it, you've seen this one at work `[beyond chapter]`. The page can learn new tricks without you installing anything. It also means that you're running code written by a stranger, and we'll get back to that when we talk about disadvantages.

So there they are, six rules, and we ran into nearly every one of them simply because something broke.

## 5. The rule almost nobody follows

Think about how you use an online shop that you've never seen before. Nobody gave you a manual. You open the front page, see a link to "Laptops," click it, see a button "Add to cart," and so on until you've spent your money. You didn't know a single address in that shop except the first one. If they move the checkout somewhere else tonight, you won't notice tomorrow, because you'll click on the button again and it'll take you to the new place.

Now think about how a *program* uses an API. A programmer reads the documentation, finds out that orders are cancelled at `/order/123/cancel`, and types that address into the code. If it changes, the program breaks.

Fielding's idea was that programs should be able to do what you do in the shop. The answer should contain links to whatever can be done next:

```json
{
  "data": { "id": 123, "status": "processing", "item": "Laptop", "quantity": 1 },
  "_links": {
    "self":   { "href": "/order/123",        "method": "GET" },
    "cancel": { "href": "/order/123/cancel", "method": "POST" }
  }
}
```

There's something clever in here. Suppose the laptop gets shipped, and shipped orders can't be cancelled. The server just leaves out the `cancel` link. An app that shows a button for each link it finds will stop showing the cancel button, and nobody had to program the rule "no cancelling after shipping" into the app. It lives in one place, on the server. `[beyond chapter]`

This principle has one of the worst names in computing: **HATEOAS**, for *Hypermedia As The Engine Of Application State*. If you ever have to say it out loud, you have my sympathy.

And now the comical part. This rule belongs to REST just as much as the others do. Fielding has insisted on it in public. And hardly anyone follows it. Look at the APIs of Google or Meta and you'll mostly find no links.

Are they all lazy? I don't think so, and the book gives good reasons. The server has to work out, for every answer, what this particular user may do with this particular thing at this moment. The answers get longer. The client gets more complicated, because following links and deciding what to do with them is harder than calling an address you know. There are at least five competing formats for writing the links down. And after all that work, the programmer *still* has to read the documentation. A link tells you that you can cancel. It doesn't tell you whether that costs a fee.

You can do it because you're a human being, and when you see "Add to cart," you know what a cart is. The program doesn't. `[beyond chapter]`

### A ladder with four steps

In 2008 Leonard Richardson suggested a way to talk about this without shouting. He described four levels.

At **level 0** there's a single address, and everything gets thrown at it with the same method. It's like a shop with one tiny window: you shout what you want and hope for the best. SOAP, an older style, usually works like that. At **level 1** each thing has its own address, but there's still only one method. At **level 2** you also use the methods properly, one for reading, one for deleting, and so on. At **level 3** you add the links.

The authors of the book are strict about words here. Only an API at level 3 may be called **RESTful**. The others are **RESTless**, which I find rather charming. Nearly every API that calls itself RESTful is in fact restless, sitting at level 2, and the authors say that this is perfectly fine for most purposes. They'd only like you to be honest about it. When would you climb to the top? When the rules of your application change often and the clients need to find out by themselves.

Our weather-api is restless as well. But it has one link that everybody loves. When you ask for a page of cities, you get the address of the next page along with it. You don't calculate anything, you just follow `next` until there isn't one. `[beyond chapter]`

## 6. Choosing good addresses

These are some of the addresses in the Weather Forecast Service, the example that the book builds:

```text
/api/cities             all the cities
/api/cities/{uuid}      one of them
/api/forecasts          the weather to come
/api/history            the weather that has been
```

It looks as if nobody had to think about it. That's usually a sign that somebody did.

Take the plural. `cities` is a drawer with many cities in it, and `/api/cities/{uuid}` is one sheet from the drawer. So far so good. By that logic it should be `histories`. But a city has only one past! If you saw `/api/histories`, you'd wonder what the others were. So `history` stays singular. With the forecast it's the other way round. In everyday English we say "the weather forecast," singular, but the service returns one for each of several days, so it became `forecasts`. There's a rule, and there are reasons for breaking it, and the reasons are always about what a reader will think when they see the name.

Then there's a more serious question. A forecast belongs to a city, so shouldn't it live *inside* the city, at `/api/cities/{uuid}/forecasts`? It looks tidy. But that address can only ever mean "the forecasts for this one city." One day somebody will want to compare three cities, and there's no way to say it. With a separate `/api/forecasts` you have room for that. When you nest one thing inside another, you're making a claim about how the world is organised, and you may regret it.

And what do you do when you have to change the API in a way that breaks old programs? You need both versions for a while, so the client has to say which one it wants. The Weather Forecast Service puts it into the query, `/api/cities?version=v1`, and if you don't say anything, you get `v1`. REST itself has no opinion on this. Everyone does it their own way, and Meta's Graph API had reached version 22 by the time the book was written.

## 7. The reply that never came

Here's a puzzle that sounds trivial and isn't.

You're on a train. You tap "Order." At that moment the train goes into a tunnel, and you see nothing but a spinning wheel. When you come out on the other side, the app says that the connection was lost.

Did you order the thing or not?

Think about it before you read on. Perhaps your request never arrived. Then you should send it again. Or perhaps it arrived, the shop took your order, and the *confirmation* got lost on the way back. Then you should certainly not send it again. And the important point is that from where you're sitting, **these two cases look exactly the same**. There is no way to tell, however clever the app is.

So we can't know what happened. But maybe we can arrange things so that we don't need to know. Suppose that sending the request twice did the same as sending it once. Then you'd simply send it again and stop worrying.

Some actions are like that. If you press the button for the elevator ten times, one elevator comes. (People do press it ten times. It calms them.) A vending machine is different: ten times gives you ten chocolate bars and an empty purse. An action of the elevator kind is called **idempotent**. A mathematician would write it like this, where *f* is what the request does to the state of the server: `[beyond chapter]`

$$f(f(x)) = f(x)$$

Do it once, do it again, and the second time changes nothing.

Now let's go through the HTTP methods and *think* about which kind they are, instead of memorising a table.

`GET` only looks. Look twice, and nothing has changed. In fact `GET` promises even more: the client isn't asking for any change at all. That's called **safe**. The server may still write a line into its log when you visit, but you didn't ask for that, so it isn't your fault.

`PUT` means "make it look like this": the complete new version of the thing `[beyond chapter]`. "The city is called Oslo." If I tell you twice that it's called Oslo, it's still called Oslo. Idempotent.

`DELETE` is my favourite, since people argue about it. The first `DELETE` answers `200`, all fine. You send it again and get `404`, no such thing. Two different answers! So is it idempotent? Yes. The definition talks about the state of the *server*, and says nothing about the reply. After one `DELETE` the city is gone. After two it's just as gone.

`PATCH` means "change this part" `[beyond chapter]`. That one depends on what you ask for. "Set the temperature to 5" can be repeated all day long. "Add 1 to the temperature" can't. Since nobody can be sure, it counts as not idempotent.

And `POST`, which creates things, is the vending machine. Do it twice and you have two orders. So the app in the tunnel must not blindly repeat it. What can it do? It could make up a number for the order and send it along. If the same number arrives a second time, the shop knows that it already has this one. We've turned a vending machine into an elevator. `[beyond chapter]`

One warning. All of this is a promise, and nobody checks it. HTTP can't look into your code. If you write a `GET` handler that deletes a city, it'll delete a city, and the first search engine that comes along and follows the link will delete it for you. `[beyond chapter]`

## 8. How to recognise someone you've forgotten

We've made ourselves a problem. In section 4 we were proud of a server that forgets you the moment it has answered. But only an administrator should be allowed to delete a city. How can the server know that you're the administrator if it has never seen you before, every single time?

You could send your name and password with each request. It would work, but then your password is travelling around all day, and the server has to check it over and over. We'd like something better: prove who you are *once*, and get something you can show from then on.

First attempt. After you log in, the server gives you a note that says `{"id": 2}`, and you show this note with each request. The server reads it and knows that you're user 2. Nothing has to be remembered, because the information is on the note.

I'm sure you see the hole. I take a pencil, change the 2 to a 1, and now I'm the administrator.

So the note needs a seal, something that only the server can make and that no longer fits if the text has been changed. And here mathematics gives us a wonderful tool. There's a recipe called HMAC-SHA256. It takes a text and a secret and stirs them into a number that looks completely random. Change a single letter in the text and you get an entirely different number. And without the secret, there's no known way to work out what the number should be.

The server writes the note, calculates the seal with its secret, and gives you both. When you come back, it calculates the seal again from the note you're showing. If the two are equal, then the note is exactly as the server wrote it. If you changed the 2 to a 1, they're different, and you're out.

Couldn't you guess the seal? It has 256 bits, so there are $2^{256}$ possibilities, about $10^{77}$. Suppose you try a billion every second. The universe is about $4 \times 10^{17}$ seconds old, so if you had started at the very beginning, you'd have tried some $10^{26}$ by now. You'd have hardly begun. (If the server's secret is the word "secret," that's another matter. Then I guess the *secret* and make my own seals.) `[beyond chapter]`

This sealed note is called a **JSON Web Token**, or **JWT**. The one in the book looks like this:

```text
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.
eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.
cThIIoDvwdueQB468K5xDc5633seEFoqwxjF_xSJyQQ
```

It looks like a secret code, and many people believe that it is one. It isn't. The first two lines are ordinary JSON, only written with an alphabet that is safe to use in web addresses. Undo that, and you can read them:

```text
{"alg": "HS256", "typ": "JWT"}
{"sub": "1234567890", "name": "John Doe", "iat": 1516239022}
```

The first says which recipe was used for the seal. The second is the note itself, and the pieces of information on it are called **claims**. The third line is the seal. So a JWT is like a postcard with a wax seal on it: nobody can change what it says without being caught, but every postman can read it. Don't write anything on it that you wouldn't put on a postcard. `[beyond chapter]`

### What if somebody steals it?

The seal proves that the *note* is genuine. It doesn't say anything about who is *holding* it. If a thief copies your token, the server sees a perfectly good token. There's nothing to notice.

We can't prevent that completely, but we can make the stolen thing go bad quickly, like milk. The token you show with each request, the **access token**, is only valid for a short time. In our weather-api it's five minutes `[beyond chapter]`. And so that you don't have to type your password every five minutes, you get a second one, the **refresh token**, which you keep in a safe place and use for one thing only: getting a new access token.

You send the access token in a header, like this:

```http
Authorization: Bearer ACCESS_TOKEN
```

Don't put it into the address. Addresses end up in the history of your browser and in the log files of servers, and you don't want your key lying around there.

What about logging out? If nobody remembers anything, there is nobody to tell! And that's a real limit of the idea. If you want to be able to cancel a token before it expires, the server has to keep a list of the cancelled ones and look at it. So we've brought back a small piece of memory. The authors say so quite openly: a JWT is stateless for checking who you are, but as soon as you want to take a token back, you need storage.

### Two questions that sound alike

"Who are you?" is **authentication**. "Are you allowed to do that?" is **authorization**. At the airport, your passport answers the first one and your boarding pass the second. The pilot may enter the cockpit and you may not, even though nobody doubts who you are. `[beyond chapter]`

You'll hear two more names in this neighbourhood. **OAuth 2.0** is about the second question: it lets one program act for you at another one. **OpenID Connect** is built on top of it and adds the first question, which is why it's used when you log in once and get into many places.

### And the envelope

All of this is worth very little if anyone along the way can read your traffic and copy the token. So everything has to travel encrypted, with **TLS**. That's what turns `http` into `https`.

TLS needs a certificate, a kind of passport for the server. You can draw one yourself, and that's called *self-signed*. It encrypts just as well, but it only says "I am who I am because I say so," and your browser is right to complain about it. On your own machine that doesn't matter. In public, you want one signed by an authority that browsers trust, and Let's Encrypt gives them away for free.

## 9. The life of a city

We have all the pieces now. Let's watch them work together, by following the examples of the chapter from start to finish. The database has six cities: Cairo, Istanbul, Mexico City, Sao Paulo, Sydney and Tokyo.

### A look at the list

With six cities you could send the whole list. With six million you couldn't, so the list comes in pages. Let's ask for the second page, with one city on each:

```http
GET /api/cities?page=2&page_size=1
```

```json
{
  "count": 6,
  "next": "http://localhost:8000/api/cities?page=3&page_size=1",
  "previous": "http://localhost:8000/api/cities?page_size=1",
  "results": [{ "name": "Istanbul", "country": "Turkey", "...": "..." }]
}
```

The cities are sorted by name, so Cairo is on page 1 and Istanbul on page 2. Nobody asked us to log in, because reading is open to everyone.

You can have other wishes. This one says "only the names, only from Africa, sorted backwards":

```text
GET /api/cities?fields=name&search_region=Africa&sort=-name
```

And back comes Cairo, with its name and nothing else. Remember this little trick of picking the fields. In the next chapter somebody takes it seriously and builds a whole new style of API out of it.

### Copenhagen is born

Now we want to add a city, and for that we need to be an administrator. We send a name and password to `/api/jwt/obtain` and get our two tokens. Then:

```http
POST /api/cities
Authorization: Bearer ACCESS_TOKEN
Content-Type: application/json

{"name": "Copenhagen", "country": "Denmark", "region": "Europe", "timezone": "Europe/Copenhagen", "latitude": 55.676100, "longitude": 12.568300}
```

Put yourself in the place of the server. A message has arrived from out there, from anybody, and it wants to change your data. You should be suspicious. Is there a token, and is the seal right? If not, `401`: I don't know who you are. Is this person an administrator? If not, `403`: I know who you are, and the answer is no. `[beyond chapter]` Is there a name? Is the latitude a possible latitude? If not, `400`: your data is wrong. Only when all of that is settled do you touch the database.

The book calls this attitude **defensive programming**. You assume that whatever comes in is wrong or malicious until you've convinced yourself of the opposite. Most people who send you nonsense aren't villains, they've made a typing mistake. But the same checks take care of both.

This time everything is in order, and the answer is `201 Created`. The first digit tells you a lot, by the way. A `2` means it worked, a `4` means that you made a mistake, and a `5` means that *we* did. So with a `4` there's no point in sending the same thing again, while with a `5` you might try later. `[beyond chapter]`

Did you notice where we sent it? To `/api/cities`, the whole drawer. We couldn't send it to the address of Copenhagen, since Copenhagen didn't have one yet. The server made it up while saving, `2a39b5ba-1dc5-4bd9-bba4-95c465067785`, and told us in the answer.

### Something odd happens

Let's look at page 2 again and admire our work. I tried this on our weather-api, and here is what came back. `[beyond chapter]`

If you ask right away, the answer is: 6 cities, and Istanbul on page 2. *Six?* We've just added the seventh!

Nothing is broken. In section 4 we decided not to do the same work twice, and the server keeps a copy of each answer for 30 seconds. We asked the same question as before, and it handed us the same answer as before. That's the bargain you make with every **cache**. You get speed, and you accept that you're sometimes looking at an old photograph. How old is too old? That depends on what's in the picture. For a list of cities, half a minute is nothing. For the balance of your bank account, you'd feel differently.

Now wait half a minute and ask again. This time there are 7 cities, and page 2 shows Copenhagen. Of course: in the alphabet it comes after Cairo and pushes everybody else back by one. Istanbul is on page 3 now.

But think about somebody who was reading the list page by page at that moment. They saw Istanbul on page 2. Then they turned to page 3, and there was Istanbul again. And if we had *deleted* Cairo instead, everything would have moved forward, and they'd have missed a city without ever knowing. "Page 3" is a position, and positions shift when the list changes. The book mentions this risk of inconsistent pages. If it matters to you, you can ask for "whatever comes after Istanbul" instead of a page number, and then it's all the same who gets added or removed further up. `[beyond chapter]`

### Mexico City disappears, and disappears again

```http
DELETE /api/cities/c1dc3ff5-5579-438b-bd8d-0aa0610cdb12?soft_delete=true
Authorization: Bearer ACCESS_TOKEN
```

The answer is `200`, and in it the city says `"deleted": true`. That's peculiar. If it's deleted, how can it say anything?

Because it was a **soft delete**. We only put a label on the city, saying "treat this as gone," and the list leaves it out from now on. The data is still there in case somebody regrets it. A **hard delete** takes it out of the database for good.

Do it again, and you get `412 Precondition Failed`. The request made sense, but the city isn't in the right state for it, since it's already soft-deleted. Now ask for a hard delete, with `soft_delete=false`, and you get `200`. This time it's really gone. And once more: `404`, there's no such city.

Four requests and three different answers. But look at what each repetition did to the server. Nothing! That's section 7 again. We can lose any of those replies in a tunnel and just ask again.

### Too much of a good thing

One last visitor. Somebody wrote a loop with a mistake in it, and now their program asks for our cities ten thousand times a minute. So we count. The Weather Forecast Service allows 1,000 requests per minute for anyone who isn't logged in, and refuses the rest. This is **rate limiting**. Companies also like it for another reason: they give you a little for free and sell you the rest.

But whom are we counting? The service looks at the IP address, and that's a rougher tool than you'd think. If there's another machine in front of our server that passes requests along, they all seem to come from *that* machine, and we'd punish everybody for the sins of one. The book suggests giving each browser a cookie with its own number, so that you can tell them apart.

## 10. Writing the contract down

You can design the most sensible API in the world, and somebody will still misunderstand it. So you write down what may be sent and what will come back. The usual format for this is called **OpenAPI** (it used to be Swagger), and it's a text file:

```yaml
openapi: 3.1.0
info:
  title: Weather Forecast Service - REST API
  version: v1
paths:
  /api/cities:
    get:
      summary: Obtain all cities
      parameters:
        - name: version
          in: query
          required: false
          schema:
            type: string
            default: v1
      responses:
        200:
          description: OK
        400:
          description: Bad request. Invalid data provided
```

A person can read this, and so can a program. A tool called Swagger UI turns it into a page where you can try out each request by clicking.

Who writes the file? You could let a tool **generate it** from your code. It's easy, but a tool only knows what's in the code. It can see that there's a parameter called `version`, but it can't tell you what you'd want it for. You could **write it by hand**. Then it says what you mean, and on the day you change the code and forget the file, it starts telling lies. Or you **generate it and then improve it by hand**, which gets you going quickly, and it'll tell lies just the same if you neglect it. There's no way that doesn't cost you some attention. We wrote [ours](../weather-api/docs/openapi.yaml) by hand.

## 11. So, is it any good?

It's a good habit to ask of any idea what you had to give up for it.

REST grows well, because a server that remembers nothing is easy to copy. It connects nearly everything with nearly everything, because every programming language speaks HTTP. When something goes wrong, you can look at the messages and read them. And the answers can be stored all along the way, right up to machines standing close to the user.

What did we pay? Requests are bigger, since everyone carries their folder around. We have only a handful of verbs, and the world has more. "Delete this order" is easy. How do you say "approve it," or "merge these two accounts"? You end up bending something. There's no agreed way to introduce a new version. And the optional rule about sending code opens a door for attackers who'd like to send *their* code.

There's one more, and it's the reason for the next chapter. The server decides what's in an answer. If you wanted only the name of a city, you get all its fields. If you wanted the city *and* its forecast, you have to ask twice.

So when would you take it? Take REST when you don't know who will be using your API or what they'll be using it with, because they'll all be able to. Take it when your world consists of things that you create, look at, change and delete. And you don't have to be faithful to it. Many systems use REST at the front door and something quicker, like gRPC or messaging, between the machines in the back.

### Where people trip

These are the warnings that the authors scatter through the chapter:

- Calling an API RESTful when it has no links in its answers.
- Believing that `PUT` is idempotent because the table says so. It is if you've written it that way.
- Pasting real tokens into a website that decodes them. Be sure that you trust it.
- Thinking that a short lifetime makes tokens safe. It makes them *safer*.
- Using a self-signed certificate in production.

And a few places where the book itself trips. In Example 5-1 an order is fetched with `POST`, although its own `self` link says `GET`. The text under Example 5-22 speaks of `/docs/api/v1`, while the code says `/api/docs/v1`. And the explanation of Example 5-10 says that deleting returns "the created resource." I mention them so you don't sit there wondering whether it's you.

## 12. Now you explain it

You can fool yourself very easily into thinking that you understand something, especially after reading a text that sounded reasonable. The cure is to explain it, out loud, to somebody who doesn't know it, without using the fancy words. If you get stuck, you've found the place to read again.

1. Explain why ten forgetful servers are easier to run than ten servers with a good memory, and what you pay for it.
2. Explain why `DELETE` is idempotent although the second one gives you a different answer.
3. Explain why you can't become the administrator by changing `"id": 2` to `"id": 1` in your token, and why a thief who changes nothing at all gets in without trouble.

<details>
<summary>What I would say</summary>

1. If the request contains everything, it doesn't matter who gets it. You can add a server, or lose one, and nobody has to be told anything. With memory, each customer is tied to the server that knows them, or the servers have to keep each other informed. The price is that everybody carries their whole story along each time, and that a thing like a shopping cart needs some other place to live.
2. Because the word is about what happens to the server, and the answer is only a report. After the first one the city is gone. The second one finds nothing to do. It says so, and leaves everything as it was.
3. The seal was made from the exact text of the note and a secret that you don't have. If you change the text, the old seal doesn't fit, and you can't make a new one. The thief shows the note exactly as it was, so the seal fits, and the seal can't tell who is holding the paper. All we can do is let it expire soon.

</details>

**If you remember only three things**

- Every resource has an address, and a handful of methods mean the same for all of them. That's what lets strangers work together.
- The server forgets the conversation, so every request must be complete. That makes it easy to add servers and to store answers.
- Most APIs leave out the links and stop at level 2, and that's usually good enough.

To see it for yourself, start the [weather-api](../weather-api/README.md), open http://localhost:3000/api/docs/v1, and live through section 9 with a city of your own. After that there's an [exercise](../exercises/01-rest/). Or read on, about [the people who got tired of asking twice](./02-graphql.md).

---

## 13. Tables to look things up

### The six rules

| Rule | In short | What you get |
|---|---|---|
| Client-server | One asks, the other answers | Each side can change on its own |
| Stateless | Every request is complete | Any server can answer |
| Cacheable | The answer says whether it may be stored | Less traffic, faster answers |
| Uniform interface | The same methods and formats everywhere | Strangers understand each other |
| Layered system | Everyone sees only their neighbour | You can add helpers in between |
| Code-on-demand (optional) | The server may send code | New abilities without an update |

### The four levels

| Level | Addresses | Methods | Links |
|---|---|---|---|
| 0 | One | One | No |
| 1 | One per resource | One | No |
| 2 | One per resource | Several | No |
| 3 | One per resource | Several | Yes |

### What the methods promise

| Method | Idempotent | Safe | Cacheable |
|---|---|---|---|
| `GET` | Yes | Yes | Yes |
| `HEAD` | Yes | Yes | Yes |
| `POST` | No | No | No, unless the server explicitly allows it |
| `PUT` | Yes | No | No |
| `DELETE` | Yes | No | No |
| `CONNECT` | No | No | No |
| `OPTIONS` | Yes | Yes | No |
| `TRACE` | Yes | Yes | No |
| `PATCH` | No | No | No |

### The same four things everywhere (CRUD)

| | SQL | HTTP | Button |
|---|---|---|---|
| Create | `INSERT` | `POST` | Add |
| Read | `SELECT` | `GET` | View, Retrieve, Search |
| Update | `UPDATE` | `PATCH`, `PUT` | Edit |
| Delete | `DELETE` | `DELETE` | Remove |

### Status codes from this chapter

| Code | Meaning |
|---|---|
| `200` OK | It worked |
| `201` Created | Something new exists now |
| `400` Bad Request | Your data is wrong |
| `401` Unauthorized `[beyond chapter]` | I don't know who you are |
| `403` Forbidden | I know, but you may not |
| `404` Not Found | There is no such thing |
| `412` Precondition Failed | It isn't in the right state for this |
| `500` Internal Server Error | Our fault |

### Level 2 or level 3?

| | Level 2 (RESTless) | Level 3 (RESTful) |
|---|---|---|
| How a client finds actions | It reads the documentation | It follows links |
| If an address changes | Clients break | Clients follow the new link |
| Size of the answers | Smaller | Bigger |
| Work for both sides | Less | More |
| Good for | Most APIs | Rules that change often |
