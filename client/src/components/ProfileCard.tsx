import { useState } from "react";
import type { User } from "./AuthForm";
import { request } from "./api";

type Props = {
  user: User;
  onSaved: () => void;
  onLogout: () => void;
};

// Crops the picture to a square and shrinks it to 256 x 256
async function shrinkImage(file: File) {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not read the picture");
  context.fillStyle = "white";
  context.fillRect(0, 0, 256, 256);
  context.drawImage(
    image,
    (image.width - side) / 2,
    (image.height - side) / 2,
    side,
    side,
    0,
    0,
    256,
    256
  );
  return canvas.toDataURL("image/jpeg", 0.85);
}

export default function ProfileCard({ user, onSaved, onLogout }: Props) {
  const [editing, setEditing] = useState(false);
  const [avatar, setAvatar] = useState(user.avatar);
  const [error, setError] = useState("");

  async function pickImage(file?: File) {
    if (!file) return;
    setError("");
    try {
      setAvatar(await shrinkImage(file));
    } catch {
      setError("That file didn't work. Try a JPG or PNG.");
    }
  }

  async function save(form: FormData) {
    setError("");
    try {
      await request("/profile", "PATCH", {
        name: form.get("name"),
        bio: form.get("bio"),
        avatar,
      });
      setEditing(false);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  function stopEditing() {
    setAvatar(user.avatar);
    setError("");
    setEditing(false);
  }

  const picture = avatar ? (
    <img className="avatar" src={avatar} alt="Your profile picture" />
  ) : (
    <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
  );

  if (!editing) {
    return (
      <section>
        {picture}
        <h2>Hi, {user.name}!</h2>
        <p>{user.bio || "No bio yet. Tell people what you train for!"}</p>
        <p>{user.email}</p>
        <div className="slots">
          <button onClick={() => setEditing(true)}>Edit profile</button>
          <button className="undo" onClick={onLogout}>
            Log out
          </button>
        </div>
      </section>
    );
  }

  return (
    <section>
      {picture}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(new FormData(e.currentTarget));
        }}
      >
        <label>
          Picture
          <input
            type="file"
            accept="image/*"
            onChange={(e) => pickImage(e.target.files?.[0])}
          />
        </label>
        <label>
          Name
          <input name="name" defaultValue={user.name} maxLength={50} required />
        </label>
        <label>
          Bio
          <textarea
            name="bio"
            defaultValue={user.bio}
            maxLength={200}
            rows={3}
          />
        </label>
        <div className="slots">
          <button>Save</button>
          <button type="button" className="undo" onClick={stopEditing}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}